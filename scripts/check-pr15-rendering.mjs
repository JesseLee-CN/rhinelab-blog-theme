// Browser regression for the B extraction; does not sample performance.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";

const server = await createServer({ server: { host: "127.0.0.1", hmr: false, watch: null } });
await server.listen();
let browser;
const results = [];
try {
  browser = await chromium.launch({ args: ["--use-angle=default", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
  const page = await browser.newPage({
    viewport: { width: 800, height: 450 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(
    `${server.resolvedUrls.local[0]}reference/performance.html`,
  );
  await page.waitForFunction(() => window.bench, null, { timeout: 60000 });
  results.push(
    ...(await page.evaluate(async () => {
      const scene = bench.scene,
        canvas = scene.renderer.domElement,
        checks = [];
      const record = (name, passed) =>
        checks.push({ name, passed: Boolean(passed) });
      const { overviewBlend } = await import("/src/film-motion.ts");
      const frame = f => {
        const time = f / 25 - 5;
        scene.update(scene.clock + 1 / 25, { time, overview: overviewBlend(time), reveal: 1, zoom: 0, lift: 0 });
      };
      // 必须在首次交互绘制之前检查，避免基准场景本身提前填满程序缓存。
      scene.warmupFilm();
      const programs = scene.renderer.info.programs.length;
      scene.setMode("hidden");
      for (const f of [672.6, 673, 710, 755, 756, 775, 790, 804]) frame(f);
      const aoProjection = scene.ao.ssaoMaterial.uniforms.cameraProjectionMatrix.value.clone();
      const mutations = new MutationObserver(() => {});
      mutations.observe(canvas, { attributeFilter: ["width", "height"] });
      scene.resize();
      record("overview resize preserves the closing shot's AO projection",
        aoProjection.elements.every((v, i) =>
          Math.abs(v - scene.ao.ssaoMaterial.uniforms.cameraProjectionMatrix.value.elements[i]) < .02));
      record("same-size handoff keeps the drawing buffer", mutations.takeRecords().length === 0);
      mutations.disconnect();
      scene.setMode("archive");
      scene.update(scene.clock + 1 / 25);
      record("Film warmup covers rack, light well, selected card and overview",
        scene.renderer.info.programs.length === programs);

      await bench.prepare("static", { quality: { shadows: 1024 } });
      const pick = scene.pickCell.bind(scene);
      const events = [];
      scene.pickCell = (x, y) => {
        events.push([x, y]);
        return pick(x, y);
      };
      const move = (x, y) =>
        canvas.dispatchEvent(
          new PointerEvent("pointermove", {
            clientX: x,
            clientY: y,
            pointerType: "mouse",
          }),
        );
      move(400, 210);
      move(410, 220);
      move(420, 230);
      record("hover waits for next update", events.length === 0);
      bench.draw();
      record(
        "hover samples only latest pointer once",
        events.length === 1 && events[0][0] === 420 && events[0][1] === 230,
      );
      move(430, 240);
      canvas.dispatchEvent(new PointerEvent("pointerleave"));
      bench.draw();
      record(
        "pointer leave clears pending hover",
        events.length === 1 && scene.hoverCell === null,
      );
      move(440, 250);
      scene.cancelPointer();
      bench.draw();
      record("pointer cancellation clears pending hover", events.length === 1);
      scene.pickCell = pick;

      await bench.prepare("static", { quality: { shadows: 1024 } });
      let shadowUpdates = 0;
      const observeShadow = () => {
        const shadow = scene.renderer.shadowMap,
          renderShadow = shadow.render;
        shadow.render = function (...args) {
          if (this.enabled && this.needsUpdate) shadowUpdates++;
          return renderShadow.apply(this, args);
        };
        return () => {
          shadow.render = renderShadow;
        };
      };
      let stopObserving = observeShadow();
      scene.labelTexture.needsUpdate = true;
      bench.draw();
      record("texture-only redraw reuses shadow map", shadowUpdates === 0);
      const loss = scene.renderer
        .getContext()
        .getExtension("WEBGL_lose_context");
      if (!loss)
        throw new Error("WEBGL_lose_context is required for this regression");
      stopObserving();
      // Drain queued draws before timing context recreation on software WebGL.
      const gl = scene.renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("WebGL restoration timed out")),
          60000,
        );
        canvas.addEventListener(
          "webglcontextrestored",
          () => {
            clearTimeout(timeout);
            resolve();
          },
          { once: true },
        );
        canvas.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            setTimeout(() => loss.restoreContext(), 50);
          },
          { once: true },
        );
        loss.loseContext();
      });
      // Three replaces renderer.shadowMap during context restoration.
      stopObserving = observeShadow();
      bench.draw();
      record("context restore invalidates shadow cache", shadowUpdates > 0);
      const restored = shadowUpdates;
      scene.labelTexture.needsUpdate = true;
      bench.draw();
      record("shadow reuse resumes after restore", shadowUpdates === restored);

      // prepare advances the model without drawing, then resumes real frames.
      await bench.prepare("detail", { quality: { shadows: 1024 } });
      record("detail warm-up keeps pending shadow updates", shadowUpdates > restored);
      stopObserving();
      record(
        "detail draws with shared packed depth",
        scene.ao.normalRenderTarget.depthBuffer &&
          scene.ao.normalRenderTarget.textures.length === 2,
      );
      record(
        "shadow-only mesh restored after AO and colour passes",
        scene.shadowCoverage.mesh.visible &&
          scene.shadowCoverage.mesh.count > 0,
      );
      record(
        "AO fullscreen targets have no redundant depth",
        !scene.ao.ssaoRenderTarget.depthBuffer &&
          !scene.ao.blurRenderTarget.depthBuffer,
      );
      record(
        "each visible instance maps to its original archive cell",
        scene.drawnCells.length === scene.instances[0].count &&
          scene.drawnCells.length > 0 &&
          scene.drawnCells.length < scene.shadowCoverage.mesh.count &&
          scene.drawnCells.every(cell => scene.cells.includes(cell)),
      );
      const stats = scene.getStats();
      record("Film loads the Visit rack, shell and rotors", stats.lighting && stats.hero && stats.stock && stats.rotors);
      scene.setMode("hidden");
      scene.select(0);
      frame(711);
      record("opening uses a lit rack within the instance pool",
        !scene.model.visible && scene.drawnCells.length > 0 &&
        scene.shadowCoverage.mesh.count <= scene.instances[0].instanceMatrix.count);
      frame(770);
      record("flare hands the selected tray to the inspection model", scene.model.visible &&
        !scene.drawnCells.some(c => c.lane === scene.selectedCell.lane && c.row === scene.selectedCell.row));
      frame(775);
      const startPitch = scene.visit.pitch.value;
      frame(790);
      const middlePitch = scene.visit.pitch.value;
      frame(804);
      const position = scene.model.position.clone();
      const projected = position.clone().project(scene.camera);
      const aim = scene.cameraAim.clone();
      const fov = scene.camera.fov;
      scene.setMode("archive");
      scene.update(scene.clock + 1 / 25);
      record("Film eases into the overview without opening detail",
        startPitch < middlePitch && middlePitch < scene.visit.pitch.value &&
        scene.detail === 0 && position.distanceTo(scene.model.position) < .01 &&
        aim.distanceTo(scene.cameraAim) < .01 && Math.abs(fov - scene.camera.fov) < .01 &&
        projected.distanceTo(scene.model.position.clone().project(scene.camera)) < .005);
      const initialHeight = scene.model.position.y;
      for (let i = 0; i < 15; i++) scene.update(scene.clock + 1 / 25);
      record("idle wave runs without pointer input immediately after opening",
        scene.idleGain > .99 && Math.abs(scene.model.position.y - initialHeight) > .0001);
      record("interactive picking returns to the loop pool", scene.drawnCells.length > 0 &&
        scene.drawnCells.every(cell => scene.cells.includes(cell)));
      return checks;
    })),
  );
  console.log(JSON.stringify({ checks: results, pageErrors: errors }, null, 2));
  for (const result of results) assert.equal(result.passed, true, result.name);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
}
