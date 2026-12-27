import '@fontsource/lexend/latin-400.css';
import '@fontsource/lexend/latin-700.css';
import '@fontsource/grenze-gotisch/latin-600.css';
import './style.css';
import { forgetWords } from './draw';
import { LEVELS, levelById, type Level } from './levels';
import type { Choice } from './levels/types';
import { drawMap, nextLevel, stars } from './map';
import { balanceGame, buildGame, flaskGame, saltGame, type Game } from './play';
import { FULL, HINT, METER, QUIZ, award, bestFor, quizPoints, taskPoints, total } from './progress';
import { Stage } from './stage';
import { prose } from './text';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const app = $('app'), work = $('work'), over = $('over'), noteBox = $('note'), actions = $('actions'), canvas = $<HTMLCanvasElement>('canvas');

let stage: Stage;
let level: Level | null = null;
let game: Game | null = null;
let hints = 0, metered = false, busy = false, solved = false;
let visit = 0; // goes up each time the screen changes, so a slow test can tell the player has left

const say = (text: string, tone: 'miss' | 'hit' | '' = '') => { noteBox.className = `note ${tone}`; noteBox.innerHTML = `<p>${prose(text)}</p>`; };
const score = () => ($('score').textContent = String(total()));

// ---------------------------------------------------------------- screens

function showMap() {
  const from = level?.id;
  visit++;
  app.dataset.screen = 'map';
  stage.active = false;
  level = null; game = null;
  drawMap($('tree'), openLevel);
  if (from) document.querySelector(`[data-id="${from}"]`)?.scrollIntoView({ block: 'center' });
}

function show(title: string) {
  app.dataset.screen = 'play';
  delete app.dataset.solved;
  $('title').innerHTML = title;
  hints = 0; metered = false; busy = false; solved = false;
  score();
  const now = ++visit;
  const host = { work, over, say, here: () => visit === now, busy: (on: boolean) => { busy = on; drawActions(); } };
  if (!level) game = buildGame(null, host);
  else if (level.kind === 'build') game = buildGame(level, host);
  else if (level.kind === 'salt') game = saltGame(level, host);
  else if (level.kind === 'balance') game = balanceGame(level, host);
  else game = flaskGame(level, host);
  app.dataset.kind = level?.kind ?? 'lab';
  $('mission').innerHTML = prose(game.mission);
  canvas.setAttribute('aria-label', game.label);
  say(game.opening);
  drawActions();
  work.scrollTop = 0;
  stage.active = true;
  const card = over.querySelector<HTMLElement>('.card');
  stage.show(game.scene, card ? card.offsetLeft + card.offsetWidth : 0);
}
function openLevel(id: string) { level = levelById(id); show(`${level.title} ${stars(level.stars)}`); }
function openLab() { level = null; show('The Lab'); }

// ---------------------------------------------------------------- playing

const button = (text: string, f: () => void, main = false) => {
  const b = document.createElement('button');
  b.className = `btn ${main ? 'primary' : ''}`;
  b.innerHTML = text;
  b.disabled = busy;
  b.onclick = f;
  return b;
};
function drawActions() {
  actions.innerHTML = '';
  if (!level || !game || solved) return;
  actions.append(button(game.verb, check, true));
  if (hints < level.hints.length) actions.append(button(`Hint <small>−${HINT}</small>`, hint));
  if (game.meter && !metered) actions.append(button(`pH meter <small>−${METER}</small>`, () => { metered = true; game!.meter!(); say('The meter’s on. The pH now changes as you do.'); drawActions(); }));
  const worth = document.createElement('p');
  worth.className = 'worth';
  worth.innerHTML = `Worth <b>${taskPoints(hints, metered)}</b>, plus ${QUIZ} for the question after`;
  actions.append(worth);
}
function hint() {
  hints++;
  noteBox.className = 'note';
  noteBox.innerHTML = `<ol>${level!.hints.slice(0, hints).map((h) => `<li>${prose(h)}</li>`).join('')}</ol>`;
  drawActions();
}
async function check() {
  if (busy || solved || !game || !level) return;
  const mine = game, result = await game.check();
  if (game !== mine) return; // they left while it was running
  if (!result.ok) {
    if (result.text.startsWith('+')) say(result.text.slice(1), 'hit'); // one of several found
    else say(result.text, 'miss');
    drawActions();
    return;
  }
  solved = true;
  app.dataset.solved = '';
  const points = taskPoints(hints, metered);
  award(level.id, points);
  score();
  game.done();
  say(result.text, 'hit');
  noteBox.insertAdjacentHTML('beforeend', `<p>${prose(level.why)}</p>`);
  actions.innerHTML = '';
  ask(points);
}

/** One question about why it works. The first answer is worth the most. */
function ask(points: number) {
  const { quiz, id } = level!;
  const choices: Choice[] = [quiz.right, ...quiz.wrong];
  for (let i = choices.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [choices[i], choices[j]] = [choices[j], choices[i]]; }
  let wrong = 0;
  work.innerHTML = `<div class="quiz" role="group" aria-labelledby="ask"><h3 id="ask">${prose(quiz.ask)}</h3>${choices.map((c, i) => `<div><button data-c="${i}">${prose(c.text)}</button><p hidden></p></div>`).join('')}</div>`;
  work.scrollTop = 0;
  work.closest('.panel')!.scrollTop = 0;
  const done = (sum: number) => {
    actions.innerHTML = '';
    const next = nextLevel(id);
    if (next) actions.append(button(`Next: ${next.title}`, () => openLevel(next.id), true));
    actions.append(button('Play again', () => openLevel(id)), button('Map', showMap));
    const p = document.createElement('p');
    p.className = 'worth';
    p.innerHTML = `You scored <b>${sum}</b> of ${FULL}${bestFor(id) > sum ? `. Your best is ${bestFor(id)}` : ''}`;
    actions.append(p);
  };
  work.querySelectorAll<HTMLButtonElement>('[data-c]').forEach((b) => {
    b.onclick = () => {
      if (b.getAttribute('aria-disabled')) return;
      const c = choices[Number(b.dataset.c)], p = b.nextElementSibling as HTMLElement;
      p.hidden = false;
      p.innerHTML = prose(c.why);
      b.setAttribute('aria-disabled', 'true');
      if (c !== quiz.right) { wrong++; b.className = 'no'; return; }
      b.className = 'yes';
      work.querySelectorAll('[data-c]').forEach((x) => x.setAttribute('aria-disabled', 'true'));
      const sum = points + quizPoints(wrong);
      award(id, sum);
      score();
      done(sum);
    };
  });
  actions.append(button('Skip the question', () => done(points)));
}

// ---------------------------------------------------------------- start

try {
  stage = new Stage(canvas);
  $('to-map').onclick = showMap;
  $('lab').onclick = openLab;
  canvas.addEventListener('keydown', (e) => { if (!solved && game?.key?.(e)) { e.preventDefault(); } });
  const tick = () => { requestAnimationFrame(tick); if (game && !solved) { game.tick?.(); if ('bench' in game) canvas.style.cursor = (game as ReturnType<typeof buildGame>).bench.cursor(); } else canvas.style.cursor = ''; };
  tick();
  document.fonts.load('700 20px Lexend').then(() => forgetWords());
  showMap();
  if (import.meta.env.DEV) Object.assign(window, { LEVELS, stage, game: () => game, level: () => level, openLevel, showMap });
} catch (e) {
  console.error(e);
  document.body.innerHTML = '<p class="fatal">Chemistry Alchemist needs WebGL to draw its molecules, and this browser has it switched off. Try another browser, or turn on hardware acceleration in the settings.</p>';
}
