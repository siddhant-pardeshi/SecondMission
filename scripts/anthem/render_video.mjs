/* Offline renderer for the SecondMission anthem.
   Draws every frame of the shared scene engine (scenes.js) in headless
   Chromium — playwright-core driving the Edge or Chrome already on the
   machine — and pipes the frames into ffmpeg together with the mastered audio.
   Nothing here runs in the app; it only regenerates the committed media.

   Setup (never touches package.json):
     npm i --no-save playwright-core

   Usage:
     node scripts/anthem/render_video.mjs vertical            # 1080x1920 master, MP4 + AAC
     node scripts/anthem/render_video.mjs teaser             # 1280x720 README teaser
     node scripts/anthem/render_video.mjs gif                # looping GIF of the hook
     node scripts/anthem/render_video.mjs poster             # README poster 1080x1920
     node scripts/anthem/render_video.mjs og                 # social preview 1200x630
     node scripts/anthem/render_video.mjs stills --t 0.5,2.6 # review frames -> tmp/anthem-stills

   Options: --fps N  --crf N  --scale 0.5 (quick draft)  --t a,b,c  --from S --to S */
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CUES } from "../../lib/anthemCues.js";
import { TEASER, validateCues } from "../../lib/anthem.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..", "..");
const STILLS_DIR = "tmp/anthem-stills";

const MODES = {
  vertical: { w: 1080, h: 1920, kind: "video", out: "public/anthem/anthem-vertical.mp4", fps: 30, crf: 27 },
  teaser: { w: 1280, h: 720, kind: "video", out: "public/anthem/anthem-teaser.mp4", fps: 30, crf: 25, teaser: true },
  gif: { w: 404, h: 720, kind: "gif", out: "public/anthem/anthem-teaser.gif", fps: 12, from: 0, to: 3.95 },
  poster: { w: 1080, h: 1920, kind: "poster", out: "public/anthem/anthem-poster.jpg" },
  og: { w: 1200, h: 630, kind: "poster", out: "public/anthem/anthem-og.jpg" },
  stills: { w: 1080, h: 1920, kind: "stills" },
};

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
};

/* Tiny static server for the repo root: the stage needs real http for ES
   modules, and nothing outside the repo can be reached through it. */
function serve() {
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end("bad request");
      return;
    }
    const file = path.resolve(ROOT, "." + pathname);
    if (!file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end("not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ server, port: server.address().port })));
}

/* playwright-core is optional: resolved from the project, then from a global install */
async function loadPlaywright() {
  const tried = [];
  const direct = [process.env.PLAYWRIGHT_CORE, "playwright-core"].filter(Boolean);
  for (const id of direct) {
    try {
      return createRequire(import.meta.url)(id);
    } catch {
      tried.push(id);
    }
  }
  const globals = [
    path.join(os.homedir(), "AppData", "Roaming", "npm", "node_modules", "playwright"),
    path.join(os.homedir(), ".npm-global", "lib", "node_modules", "playwright"),
    path.join("/usr", "local", "lib", "node_modules", "playwright"),
  ];
  for (const dir of globals) {
    try {
      return createRequire(path.join(dir, "package.json"))("playwright-core");
    } catch {
      tried.push(dir);
    }
  }
  throw new Error("playwright-core not found — run `npm i --no-save playwright-core` first.\nTried: " + tried.join(", "));
}

async function launch(pw) {
  const attempts = [];
  if (process.env.ANTHEM_BROWSER) attempts.push({ executablePath: process.env.ANTHEM_BROWSER });
  attempts.push({ channel: "msedge" }, { channel: "chrome" }, {});
  let last;
  for (const opt of attempts) {
    try {
      return await pw.chromium.launch({
        headless: true,
        ...opt,
        args: ["--hide-scrollbars", "--force-color-profile=srgb", "--disable-lcd-text", "--mute-audio"],
      });
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

/* CLI numbers are validated before they can reach an argument list */
const num = (v, lo, hi) => {
  const n = Number(v);
  if (!(n >= lo && n <= hi)) throw new Error("value out of range (" + lo + "–" + hi + "): " + v);
  return n;
};
const even = (n) => Math.round(n / 2) * 2;

function parseArgs(argv) {
  const o = { fps: null, crf: null, scale: 1, t: [], from: null, to: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--fps") o.fps = num(argv[++i], 1, 60);
    else if (a === "--crf") o.crf = num(argv[++i], 14, 34);
    else if (a === "--scale") o.scale = num(argv[++i], 0.125, 1);
    else if (a === "--t") o.t = String(argv[++i]).split(",").map((x) => num(x, 0, CUES.duration));
    else if (a === "--from") o.from = num(argv[++i], 0, CUES.duration);
    else if (a === "--to") o.to = num(argv[++i], 0.1, CUES.duration);
    else if (a === "draft") o.scale = 0.5;
    else throw new Error("unknown option: " + a);
  }
  return o;
}

function startFfmpeg(mode, o) {
  const fps = o.fps;
  const args = ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-i", "-"];
  if (mode.teaser) {
    args.push(
      "-i", "public/anthem/anthem.mp3",
      "-filter_complex", "[1:a]atrim=0:3.871,asetpts=PTS-STARTPTS[a0];[1:a]atrim=19.355:27.097,asetpts=PTS-STARTPTS[a1];[a0][a1]concat=n=2:v=0:a=1[a]",
      "-map", "0:v:0", "-map", "[a]", "-c:a", "aac", "-b:a", "160k", "-ar", "48000"
    );
  } else if (mode.kind === "video") {
    args.push("-i", "public/anthem/anthem.mp3", "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest");
  }
  if (mode.kind === "gif") {
    /* two-pass palette in one graph: needs -filter_complex, not -vf */
    args.push(
      "-filter_complex", "[0:v]split[s0][s1];[s0]palettegen=max_colors=64:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle",
      "-loop", "0"
    );
  } else {
    args.push(
      "-vf", "scale=" + even(o.outW) + ":" + even(o.outH) + ":flags=lanczos",
      "-c:v", "libx264", "-preset", "slow", "-crf", String(o.crf), "-pix_fmt", "yuv420p",
      "-profile:v", "high", "-level", "4.1",
      "-x264-params", "keyint=" + Math.round(fps * 2) + ":min-keyint=" + Math.round(fps),
      "-movflags", "+faststart"
    );
  }
  args.push(mode.out);
  const ff = spawn("ffmpeg", args, { cwd: ROOT, stdio: ["pipe", "ignore", "pipe"] });
  let err = "";
  ff.stderr.on("data", (d) => (err += d.toString()));
  /* if ffmpeg dies early its stdin closes: swallow the pipe error here and let
     the exit handler below report ffmpeg's own message */
  ff.stdin.on("error", () => {});
  ff.done = new Promise((ok, no) => {
    ff.on("error", (e) => no(e));
    ff.on("close", (code) => (code === 0 ? ok() : no(new Error("ffmpeg exited " + code + "\n" + err))));
  });
  ff.push = async (buf) => {
    if (ff.stdin.destroyed || !ff.stdin.writable) throw new Error("ffmpeg stopped reading frames\n" + err);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
  };
  return ff;
}

/* the stage maps teaser time to the song itself, so it always gets raw cut time */
const frameTime = (mode, o, i) => (mode.teaser ? i / o.fps : i / o.fps + (o.from ?? 0));

async function main() {
  const [name, ...argv] = process.argv.slice(2);
  const mode = MODES[name];
  if (!mode) {
    console.error("mode must be one of: " + Object.keys(MODES).join(", "));
    process.exit(2);
  }
  const o = parseArgs(argv);
  const problems = validateCues(CUES);
  if (problems.length) throw new Error("cues.json failed validation:\n - " + problems.join("\n - "));

  o.fps = o.fps ?? mode.fps ?? 30;
  o.crf = o.crf ?? mode.crf ?? 26;
  o.outW = mode.w;
  o.outH = mode.h;
  const drawW = even(mode.w * o.scale);
  const drawH = even(mode.h * o.scale);

  const { server, port } = await serve();
  const pw = await loadPlaywright();
  const browser = await launch(pw);
  const t0 = Date.now();
  try {
    const page = await browser.newPage({ viewport: { width: drawW, height: drawH }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => console.error("page error:", e.message));
    const stage = "http://127.0.0.1:" + port + "/scripts/anthem/stage.html?w=" + drawW + "&h=" + drawH;
    await page.goto(stage, { waitUntil: "load" });
    await page.waitForFunction(() => window.anthemReady, null, { timeout: 60000 });
    const fonts = await page.evaluate(() => window.anthemReady);
    console.log("fonts:", JSON.stringify(fonts), "| stage", drawW + "x" + drawH, "| mode", name);

    const decode = (u) => Buffer.from(u.slice(u.indexOf(",") + 1), "base64");
    const still = (t) => page.evaluate((tt) => window.renderFrame(tt), t).then(decode);
    /* a few frames per round trip keeps the devtools protocol from dominating */
    const framesAt = (ts) =>
      mode.teaser
        ? page.evaluate((list) => list.map((tt) => window.renderTeaser(tt)), ts)
        : page.evaluate((list) => list.map((tt) => window.renderFrame(tt)), ts);

    if (mode.kind === "poster") {
      fs.mkdirSync(path.dirname(path.join(ROOT, mode.out)), { recursive: true });
      const jpg = await page.evaluate(() => window.renderPoster("image/jpeg"));
      fs.writeFileSync(path.join(ROOT, mode.out), decode(jpg));
      console.log("wrote", mode.out, (fs.statSync(path.join(ROOT, mode.out)).size / 1024).toFixed(0) + " KB");
      return;
    }

    if (mode.kind === "stills") {
      const times = o.t.length ? o.t : [0.6, 2.6, 5, 7, 10, 12.5, 14.5, 16.2, 22, 24.5, 26, 28.5, 31, 33.5, 36, 39, 41.5, 44, 45.5, 47.5, 49.5, 51.2, 53, 55.5, 57.5];
      const dir = path.join(ROOT, STILLS_DIR);
      fs.mkdirSync(dir, { recursive: true });
      for (let i = 0; i < times.length; i++) {
        fs.writeFileSync(path.join(dir, "still-" + String(i).padStart(2, "0") + ".png"), await still(times[i]));
      }
      console.log("wrote", times.length, "stills to", STILLS_DIR, "—", times.join(", "));
      return;
    }

    const dur = mode.teaser ? TEASER.duration : mode.kind === "gif" ? (o.to ?? mode.to) - (o.from ?? mode.from) : CUES.duration;
    const frames = Math.ceil(dur * o.fps);
    const ff = startFfmpeg(mode, o);
    const BATCH = 6;
    for (let i = 0; i < frames; i += BATCH) {
      const n = Math.min(BATCH, frames - i);
      const urls = await framesAt(Array.from({ length: n }, (_, j) => frameTime(mode, o, i + j)));
      for (const u of urls) await ff.push(decode(u));
      if (i % 150 === 0 || i + n >= frames) {
        process.stdout.write("\r" + name + ": " + (i + n) + "/" + frames + " frames  " + ((Date.now() - t0) / 1000).toFixed(0) + "s   ");
      }
    }
    ff.stdin.end();
    await ff.done;
    const size = fs.statSync(path.join(ROOT, mode.out)).size;
    console.log("\nwrote", mode.out, "—", frames + " frames,", dur.toFixed(2) + "s,", (size / 1048576).toFixed(2) + " MB");
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error("\n" + (e && e.message ? e.message : e));
  process.exit(1);
});
