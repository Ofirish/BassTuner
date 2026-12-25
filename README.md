# Bass Tuner

Visual bass guitar tuner for GitHub Pages: [https://ofirish.github.io/BassTuner/](https://ofirish.github.io/BassTuner/)

Large high-contrast display, English and Hebrew, offline PWA, and a YIN pitch detector that works down to a 5-string low B (~30.87 Hz).

## Use

1. Open the site in Chrome on HTTPS.
2. Tap **Start** and allow the microphone.
3. Pluck one string firmly and let it ring.
4. Follow the big hint: **Tighten (tune up)** or **Loosen (tune down)**.
5. Tap a string to lock it as the target and hear a reference tone.

Settings for language, theme, tuning, and A4 (430–450 Hz) are saved in the browser.

## Tunings

- 4-string standard EADG
- 5-string BEADG
- 6-string BEADGC
- Drop D
- D standard
- Half-step down
- Chromatic

## Tests

```bash
node tests/run-detector.mjs
```

The harness feeds noisy sine, sawtooth, and weak-fundamental signals at 30.87, 41.2, 55, 73.4, 98, and 130.8 Hz into the detector inlined in `index.html`. Each case must land within ±1 cent with no octave error.

Demo query strings for screenshots:

- `?demo=in` in-tune E1
- `?demo=out` E1 about 22 cents sharp
- `?lang=he` Hebrew layout
