import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { loadDetectorFromIndex } = require("./extract-detector.js");
const { sineWave, sawtoothWave, weakFundamental, addNoise } = require("./generate-signals.js");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { detectPitch, centsOff } = loadDetectorFromIndex(path.join(root, "index.html"));

const SAMPLE_RATE = 48000;
const BUFFER = 8192;
const FREQS = [30.87, 41.2, 55, 73.4, 98, 130.8];

function assertClose(freq, detected, label) {
  if (!detected || !detected.frequency) {
    throw new Error(`${label}: no pitch detected`);
  }
  const cents = centsOff(detected.frequency, freq);
  const ratio = detected.frequency / freq;
  const octaveError = ratio > 1.8 || ratio < 0.55;
  if (octaveError) {
    throw new Error(
      `${label}: octave error detected ${detected.frequency.toFixed(3)} Hz vs ${freq} Hz (ratio ${ratio.toFixed(3)})`
    );
  }
  if (Math.abs(cents) > 1) {
    throw new Error(
      `${label}: ${detected.frequency.toFixed(4)} Hz is ${cents.toFixed(3)} cents off ${freq} Hz (limit ±1)`
    );
  }
  return { detected: detected.frequency, cents, probability: detected.probability };
}

function runCase(name, factory) {
  const results = [];
  for (const freq of FREQS) {
    const raw = factory(freq);
    const noisy = addNoise(raw, 0.015, Math.round(freq * 100));
    const result = detectPitch(noisy, SAMPLE_RATE, {
      minFreq: 27,
      maxFreq: 420,
      threshold: 0.12,
      minRms: 0.004,
    });
    const info = assertClose(freq, result, `${name} ${freq} Hz`);
    results.push({ name, freq, ...info });
  }
  return results;
}

const all = [];
all.push(...runCase("sine", (f) => sineWave(f, SAMPLE_RATE, BUFFER, 0.55)));
all.push(...runCase("sawtooth", (f) => sawtoothWave(f, SAMPLE_RATE, BUFFER, 0.45)));
all.push(
  ...runCase("weak-fundamental", (f) =>
    weakFundamental(f, SAMPLE_RATE, BUFFER, {
      fundamental: 0.06,
      harmonics: [0.7, 0.5, 0.35, 0.22, 0.14],
    })
  )
);

console.log("BassTuner detector tests (from index.html)");
console.log(`sampleRate=${SAMPLE_RATE} buffer=${BUFFER} cases=${all.length}`);
for (const row of all) {
  console.log(
    `PASS  ${row.name.padEnd(18)} ${row.freq.toFixed(2).padStart(7)} Hz -> ${row.detected.toFixed(4).padStart(8)} Hz  ${row.cents >= 0 ? "+" : ""}${row.cents.toFixed(3)} cents  p=${row.probability.toFixed(3)}`
  );
}
console.log(`All ${all.length} detector assertions passed (±1 cent, no octave errors).`);
