// 在静态构建上完整播放访客开场。帧间隔是 rAF 采样，不等同于 GPU 执行时长。
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { startPreviewServer } from "./reading/e2e/harness.mjs";

const directory = ".tools/boot/" + Date.now();
await mkdir(directory, { recursive: true });
console.log(directory);
const viewport = { width: 1436, height: 945 };
const target = await startPreviewServer();
let browser;
try {
  browser = await chromium.launch({ args: ["--use-angle=default", "--ignore-gpu-blocklist"] });
  for (let round = 1; round <= 3; round++) {
    const page = await browser.newPage({ viewport });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      const samples = window.samples = [];
      let prev, calls = {};
      for (const key of ["compileShader", "linkProgram", "texImage2D", "texStorage2D",
        "renderbufferStorage", "renderbufferStorageMultisample"]) {
        const original = gl[key];
        gl[key] = function (...args) {
          calls[key] = (calls[key] ?? 0) + 1;
          return original.apply(this, args);
        };
      }
      function tick(now) {
        const stage = document.getElementById("stage");
        if (stage && prev !== undefined) {
          const { mode, boot, bootFrame } = stage.dataset;
          samples.push({ now, ms: now - prev, mode, boot, frame: Number(bootFrame), ...calls });
          calls = {};
        }
        prev = now;
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
    await page.goto(target.baseUrl + "/lab/");
    await page.waitForFunction(() => window.rhine?.stats().introPhase === "ready");
    const ready = await page.evaluate(() => {
      document.querySelector('[data-entry="guest"]').click();
      return performance.now();
    });
    await page.waitForFunction(() => window.rhine.stats().mode === "archive", null, { timeout: 45000 });
    await page.waitForTimeout(1500);
    const samples = await page.evaluate(() => window.samples);
    await page.close();
    if (errors.length) throw Error(errors.join("\n"));
    const frames = samples.filter(s => s.now >= ready && s.frame >= 169);
    const handoff = frames.find(s => s.mode === "archive").now;
    if (!frames.some(s => s.boot === "array")) throw Error("未播放完整开场");
    await writeFile(directory + "/" + round + ".json",
      JSON.stringify({ viewport, browser: browser.version(), ready, handoff, samples }));
    const summary = { round, ready: Math.round(ready) };
    for (const [name, rows] of Object.entries({
      all: frames,
      entrance: frames.filter(s => s.frame >= 665 && s.frame <= 690),
      flare: frames.filter(s => s.frame >= 750 && s.frame <= 770),
      handoff: frames.filter(s => s.now >= handoff - 360 && s.now < handoff + 1000),
    })) {
      const ms = rows.map(s => s.ms);
      const sum = key => rows.reduce((n, s) => n + (s[key] ?? 0), 0);
      summary[name] = { frames: ms.length, max: Math.round(Math.max(...ms) * 10) / 10, over25: ms.filter(t => t > 25).length,
        compiles: sum("compileShader"), links: sum("linkProgram"),
        storage: sum("texImage2D") + sum("texStorage2D") + sum("renderbufferStorage") + sum("renderbufferStorageMultisample") };
    }
    console.log(JSON.stringify(summary));
  }
} finally {
  await browser?.close();
  target.stop();
}
