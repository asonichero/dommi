# Dommi

A Dom/me who keeps you to your rules, sits with you while you focus, and corrects you when you don't. For adults only.

Dommi is the companion to [Subbi](https://github.com/asonichero/subbi), turned round: here the app plays your Dom/me, and you're the sub. The rules are about your real life: checking in each morning, a focus block each day, bedtime. Breaking one has consequences, but only ones you agreed to in the terms. If you opt in, that includes real, instructed discipline: your Dom/me calls it stroke by stroke, with your own implements, calibrated to you.

- **Traffic lights.** Green carries on. Yellow pauses and puts it right. Red stops anything at once, is never held against you, and what it stopped is never owed.
- **Never when you shouldn't.** Nothing is given when you've been drinking (it waits till you're sober) or when you're ill (rules broken because you're ill are forgiven; attitude isn't, but it waits).
- **Private.** Everything stays on your device. A backup is a file you keep.

The full design is in [docs/design.md](docs/design.md).

## Running it

No build step. Serve the folder and open it:

```bash
npm run serve
```

Then open http://localhost:8125. Add `?dev` to the address for a bar that moves the clock on, for trying things out.

## Testing

```bash
npm test
```

The harness plays simulated users against Dommi for six weeks and checks the ground rules held at every spanking:

```bash
node tools/simulate.js all 42 1
```

## Layout

- `js/`: the engine, which runs in the browser and in Node: your Dom/me, the clock, rules, implements, the scale, sessions, marks, lines, the world and the save.
- `js/ui/`: the screens.
- `tools/`: the harness, and the icon maker (`npm run icons`).
- `tests/`: the tests.

Ported files from Subbi say so in their first line.
