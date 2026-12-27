# Chemistry Alchemist

**Play it:** https://jameztinkez.github.io/chemistry-alchemist/

A 3D browser game for learning chemistry by making things. It's the sister of
[Maths Warrior](https://github.com/jameztinkez/maths-warrior). There are four kinds of puzzle:

- **Build:** join atoms into molecules. They settle into their real shapes as you go, lone pairs and all.
- **Salts:** pair up ions until their charges cancel, then watch the crystal grow.
- **Reactions:** balance equations, with every molecule laid out in front of you.
- **Flask:** work out a pH or a buffer, then test it with indicator. One level tips acid into your buffer to see if it holds.

There are 58 levels in eight branches, from joining two hydrogens up to reading a skeletal formula and
building caffeine. A level is worth 200 points: 150 for the puzzle and 50 for a question about why it works.
Hints cost 25 each, and turning on the pH meter costs 50. Wrong answers cost nothing.

**The Lab** is a bench with no target. Build anything, and if it's one of the 119 molecules in the book,
the game tells you what you've made.

On the bench you can use a mouse, a finger or the keyboard: arrows move between atoms, a letter adds that atom,
2 or 3 makes a double or triple bond, J joins two atoms and Backspace removes one.

```bash
npm install
npm run dev
```

`npm test` checks the chemistry: every molecule folds cleanly, bond angles come out right, every equation and salt
balances, and every pH answer agrees with a full charge-balance calculation. Add `?all` to the address to open every
level. Pushing to `main` runs the tests and then publishes the game.

- `src/levels/`: one file for each branch. A level is its mission, answer, hints and question.
- `src/molecule.ts`: atoms and bonds, a reader for SMILES, and how two molecules are compared.
- `src/shape.ts`: folds molecules into 3D by making bonds and lone pairs push each other apart.
- `src/acid.ts`: works out the pH of any mixture.
- `src/library.ts`: the molecules the Lab knows.
- `src/play.ts`: the controls for each kind of puzzle.
- `src/scenes/` and `src/stage.ts`: the 3D pictures and the camera.
- `tools/play-all.js`: plays every level in a real browser.
- `TODO.md`: ideas for later.

## What it simplifies

- Bonds are drawn a third longer than life, so you can see them.
- Left- and right-handed versions of a molecule count as the same, and so do cis and trans.
- pH is worked out at 25 °C from concentrations, without the small corrections real solutions need.
- Only table salt, magnesium oxide and fluorite show their real crystal. Other salts are shown as a cluster of ions.
