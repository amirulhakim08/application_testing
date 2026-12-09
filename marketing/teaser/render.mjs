// Renders marketing/teaser/teaser.html into MP4 (H.264) frame by frame.
// Usage:
//   node marketing/teaser/render.mjs <outDir> [landscape|portrait|both] [--preview]
// --preview writes a few PNG stills instead of a video.
import { createRequire } from "node:module";
import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(process.argv[2] ?? ".");
const which = process.argv[3] ?? "both";
const preview = process.argv.includes("--preview");
const FPS = 30;
const FORMATS = {
  landscape: { width: 1920, height: 1080 },
  portrait: { width: 1080, height: 1920 },
};
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
try {
  for (const name of which === "both" ? Object.keys(FORMATS) : [which]) {
    const size = FORMATS[name];
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(here, "teaser.html")).href + `?format=${name}`);
    await page.waitForFunction(() => window.READY === true);
    const duration = await page.evaluate(() => window.DURATION);

    if (preview) {
      for (const t of [1.8, 4.6, 7.4, 9.9, 12.3, 15.6, 19.0]) {
        await page.evaluate((x) => window.render(x), t);
        await page.screenshot({ path: path.join(outDir, `${name}-${String(t).replace(".", "_")}.png`) });
      }
      console.log(`[${name}] preview stills written`);
      await page.close();
      continue;
    }

    const file = path.join(outDir, `kirago-teaser-${name}.mp4`);
    const ff = spawn("ffmpeg", [
      "-y", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", "-r", String(FPS), file,
    ], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));

    const frames = Math.round(duration * FPS);
    for (let i = 0; i < frames; i++) {
      await page.evaluate((x) => window.render(x), i / FPS);
      const buf = await page.screenshot({ type: "jpeg", quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (i % 60 === 0) process.stdout.write(`[${name}] ${i}/${frames}\r`);
    }
    ff.stdin.end();
    await done;
    console.log(`[${name}] ${file}`);
    await page.close();
  }
} finally {
  await browser.close();
}
