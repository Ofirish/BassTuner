"use strict";

function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function sineWave(freq, sampleRate, length, amplitude) {
  const out = new Float32Array(length);
  const amp = amplitude == null ? 0.6 : amplitude;
  for (let i = 0; i < length; i++) {
    out[i] = amp * Math.sin((2 * Math.PI * freq * i) / sampleRate);
  }
  return out;
}

function sawtoothWave(freq, sampleRate, length, amplitude) {
  const out = new Float32Array(length);
  const amp = amplitude == null ? 0.5 : amplitude;
  const step = freq / sampleRate;
  let phase = 0;
  for (let i = 0; i < length; i++) {
    out[i] = amp * (2 * phase - 1);
    phase += step;
    if (phase >= 1) phase -= 1;
  }
  return out;
}

function weakFundamental(freq, sampleRate, length, options) {
  const opts = options || {};
  const fund = opts.fundamental == null ? 0.08 : opts.fundamental;
  const harmonics = opts.harmonics || [0.55, 0.4, 0.28, 0.18, 0.12];
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let s = fund * Math.sin(2 * Math.PI * freq * t);
    for (let h = 0; h < harmonics.length; h++) {
      s += harmonics[h] * Math.sin(2 * Math.PI * freq * (h + 2) * t);
    }
    out[i] = s * 0.45;
  }
  return out;
}

function addNoise(buffer, amount, seed) {
  const rand = mulberry32(seed == null ? 1 : seed);
  const out = new Float32Array(buffer.length);
  for (let i = 0; i < buffer.length; i++) {
    out[i] = buffer[i] + (rand() * 2 - 1) * amount;
  }
  return out;
}

function mix(a, b) {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] + b[i];
  return out;
}

module.exports = {
  sineWave,
  sawtoothWave,
  weakFundamental,
  addNoise,
  mix,
};
