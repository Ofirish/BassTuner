import puppeteer from "/tmp/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(new URL("..", import.meta.url).pathname);
const OUT = process.env.SHOT_DIR || "/opt/cursor/artifacts";
mkdirSync(OUT, { recursive: true });

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function startServer() {
  const server = spawn("python3", ["-m", "http.server", "8765"], {
    cwd: ROOT,
    stdio: "ignore",
  });
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch("http://127.0.0.1:8765/index.html");
      if (res.ok) return server;
    } catch {}
    await wait(100);
  }
  throw new Error("Local server did not start");
}

async function checkNoScroll(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollH: document.documentElement.scrollHeight,
    clientH: document.documentElement.clientHeight,
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    bodyScrollH: document.body.scrollHeight,
  }));
  if (metrics.scrollH > metrics.clientH + 1 || metrics.scrollW > metrics.clientW + 1) {
    throw new Error(`${label} requires scrolling: ${JSON.stringify(metrics)}`);
  }
  return metrics;
}

const server = await startServer();
const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: [
    "--no-sandbox",
    "--disable-gpu",
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

const shots = [
  { name: "tablet_1024x620_start", w: 1024, h: 620, url: "http://127.0.0.1:8765/index.html" },
  { name: "phone_412x915_start", w: 412, h: 915, url: "http://127.0.0.1:8765/index.html" },
  { name: "tablet_1024x620_intune", w: 1024, h: 620, url: "http://127.0.0.1:8765/index.html?demo=in" },
  { name: "tablet_1024x620_outoftune", w: 1024, h: 620, url: "http://127.0.0.1:8765/index.html?demo=out" },
  { name: "phone_412x915_intune", w: 412, h: 915, url: "http://127.0.0.1:8765/index.html?demo=in" },
  { name: "phone_412x915_outoftune", w: 412, h: 915, url: "http://127.0.0.1:8765/index.html?demo=out" },
  { name: "hebrew_412x915_intune", w: 412, h: 915, url: "http://127.0.0.1:8765/index.html?demo=in&lang=he" },
  { name: "hebrew_1024x620_outoftune", w: 1024, h: 620, url: "http://127.0.0.1:8765/index.html?demo=out&lang=he" },
  { name: "phone_landscape_915x412_intune", w: 915, h: 412, url: "http://127.0.0.1:8765/index.html?demo=in" },
];

try {
  for (const shot of shots) {
    const page = await browser.newPage();
    await page.setViewport({ width: shot.w, height: shot.h, deviceScaleFactor: 1 });
    await page.goto(shot.url, { waitUntil: "networkidle0" });
    if (shot.url.includes("demo=")) await wait(900);
    const state = await page.evaluate(() => window.BassTuner && window.BassTuner.getState());
    await checkNoScroll(page, shot.name);
    const file = path.join(OUT, shot.name + ".png");
    await page.screenshot({ path: file, fullPage: false });
    console.log("SHOT", shot.name, "state", state ? { freq: state.freq, cents: state.cents, lang: state.lang } : null);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
