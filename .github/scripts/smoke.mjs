// Loads the app in headless Chrome and presses what a visitor presses.
//
//     node .github/scripts/smoke.mjs [root]
//
// checks.py parses every script and runs the pure modules under node, which
// catches a file that will not parse. It cannot catch a page that parses and
// then dies: a const read before its declaration, a listener bound to an id
// that moved, an export handler that throws. Each of those serves 200 and
// passes every other check. This drives the real page instead and fails on
// any uncaught exception or console error, a canvas never drawn, a Random
// that changes nothing, a share link that reopens something else, a PNG,
// SVG or GIF export that hands over no file or the wrong number of frames,
// and an export that never gives its buttons back.
//
// Plain node 22 and a Chrome binary, nothing installed: fetch and WebSocket
// are built in, and the DevTools protocol is JSON over that socket. Chrome
// is $CHROME if set, else the usual path for the platform. The repo serves
// itself from a tiny static server on a free port, and Chrome gets a new
// profile each run, because the app keeps Wide mode, the tour chip and the
// save slots in localStorage and a stale one would test a different page.
//
// It does not run from checks.py. Wrangler runs checks.py as its build
// command before every deploy and every `wrangler dev`, so that one stays
// quick and needs no browser. This runs as its own job in checks.yml, which
// main's branch protection requires to pass before a pull request merges.

import { spawn, execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync, statSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(process.argv[2] || join(dirname(fileURLToPath(import.meta.url)), "..", ".."));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Whether a process has ended, waiting up to ms for it. A process ended by
// a signal keeps exitCode null and sets signalCode instead, so both count.
const exited = (proc, ms) => proc.exitCode !== null || proc.signalCode !== null
  ? Promise.resolve(true)
  : Promise.race([new Promise((ok) => proc.once("exit", () => ok(true))), sleep(ms).then(() => false)]);

function chromePath() {
  if (process.env.CHROME) return process.env.CHROME;
  if (process.platform === "darwin") return "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (process.platform === "win32") return "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
    try {
      return execFileSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" }).trim();
    } catch {}
  }
  throw new Error("no Chrome found; set CHROME to its path");
}

// --- The site, served as files --------------------------------------------

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp",
  ".gif": "image/gif", ".ico": "image/x-icon", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".xml": "application/xml", ".txt": "text/plain",
  ".woff2": "font/woff2",
};

function serve() {
  const server = createServer((req, res) => {
    // A malformed escape such as /%E0%A4%A makes decodeURIComponent throw,
    // and a throw here, outside any request's try, would end the process
    // with Chrome still running and the profile left behind.
    let path;
    try {
      path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
      return res.writeHead(400).end();
    }
    let file = normalize(join(ROOT, path));
    if (file !== ROOT && !file.startsWith(ROOT + sep)) return res.writeHead(403).end();
    try {
      if (statSync(file).isDirectory()) file = join(file, "index.html");
      const body = readFileSync(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

// --- Chrome over the DevTools protocol ------------------------------------

// onSpawn hears of the process the moment it exists, not once Chrome has
// written its port: a Ctrl-C or a SIGTERM during startup runs the cleanup,
// and a process it was never told about would be left running.
async function launch(profile, onSpawn) {
  const args = [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    "--no-default-browser-check", "--disable-extensions", "--remote-debugging-port=0",
    // The moving GIF records a frame per setTimeout, which a tab Chrome
    // counts as hidden gets at most once a second.
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    `--user-data-dir=${profile}`, "--window-size=1440,900", "about:blank",
  ];
  // The runner has no user namespace sandbox to give Chrome, and the only
  // page it opens is this repo on localhost.
  if (process.platform === "linux") args.unshift("--no-sandbox");
  const proc = spawn(chromePath(), args, { stdio: "ignore" });
  onSpawn(proc);
  // A path that does not exist arrives as an 'error' event, which with no
  // listener is thrown and ends the process before the cleanup runs.
  let failed = null;
  proc.on("error", (err) => { failed = err; });
  // Port 0 lets Chrome pick a free port, which it writes here as the
  // first line, then the browser's own socket path. The file can be read
  // while it is being written, so a line counts only once it has ended.
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 150; i++) {
    if (failed) throw new Error(`Chrome did not start: ${failed.message}`);
    if (existsSync(portFile)) {
      const text = readFileSync(portFile, "utf8");
      const end = text.indexOf("\n");
      const port = end > 0 ? text.slice(0, end).trim() : "";
      if (/^\d+$/.test(port)) return { proc, port };
    }
    if (proc.exitCode !== null || proc.signalCode !== null) break;
    await sleep(100);
  }
  // Wait for it to be gone before the caller removes the profile it is
  // still writing into.
  if (proc.exitCode === null && proc.signalCode === null) {
    proc.kill("SIGKILL");
    await exited(proc, 5000);
  }
  throw new Error(failed ? `Chrome did not start: ${failed.message}` : "Chrome did not start");
}

// One DevTools socket, to a tab or to the browser itself.
async function connect(url, onEvent = () => {}) {
  const ws = new WebSocket(url);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) {
      const p = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result);
      return;
    }
    onEvent(msg.method, msg.params);
  };
  ws.onclose = () => { for (const p of pending.values()) p.reject(new Error("devtools socket closed")); pending.clear(); };
  function send(method, params = {}) {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  }
  return { send, close: () => ws.close() };
}

// The browser target, for what no tab can set: where downloads go, and
// closing Chrome so that it finishes writing its profile before exiting.
async function openBrowser(port) {
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const browser = await connect(version.webSocketDebuggerUrl);
  // Every export is read from its blob, so nothing needs to reach the disk.
  // Page.setDownloadBehavior did not stop it: each run saved its PNG, its
  // SVG and both GIFs to ~/Downloads.
  await browser.send("Browser.setDownloadBehavior", { behavior: "deny" });
  return browser;
}

// One tab. Everything a page reports that a visitor would never want to
// see is collected in `errors`, shared by every tab.
const errors = [];
async function openTab(port, label) {
  const info = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const listeners = new Set();
  const { send, close: closeSocket } = await connect(info.webSocketDebuggerUrl, (method, params) => {
    if (method === "Runtime.exceptionThrown") {
      const d = params.exceptionDetails;
      errors.push(`${label}: uncaught ${d.exception?.description || d.text}`);
    } else if (method === "Runtime.consoleAPICalled" && (params.type === "error" || params.type === "assert")) {
      errors.push(`${label}: console.${params.type} ${params.args.map((a) => a.description ?? a.value).join(" ")}`);
    } else if (method === "Log.entryAdded" && params.entry.level === "error" && !/cloudflareinsights/.test(params.entry.url || "")) {
      // A 404 for one of the app's own files lands here.
      errors.push(`${label}: ${params.entry.source} ${params.entry.text} ${params.entry.url || ""}`.trim());
    } else if (method === "Page.javascriptDialogOpening") {
      errors.push(`${label}: unexpected dialog "${params.message}"`);
      send("Page.handleJavaScriptDialog", { accept: false }).catch(() => {});
    }
    for (const fn of listeners) fn(method, params);
  });
  async function evaluate(expression) {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`${label}: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    return r.result.value;
  }
  // Resolves true once the expression is truthy, false if it never is.
  // Every caller turns false into a failing check: a wait that times out
  // and carries on is how a wedged export used to pass.
  async function waitFor(expression, ms) {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) {
      if (await evaluate(expression)) return true;
    }
    return false;
  }
  async function navigate(url) {
    const loaded = new Promise((ok) => {
      const fn = (method) => { if (method === "Page.loadEventFired") { listeners.delete(fn); ok(); } };
      listeners.add(fn);
    });
    await send("Page.navigate", { url });
    await Promise.race([loaded, sleep(15000).then(() => { throw new Error(`${label}: load event never fired`); })]);
  }
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  // The analytics beacon would count the test as a visit.
  await send("Network.setBlockedURLs", { urls: ["*cloudflareinsights.com*"] });
  // Every file the app saves goes through URL.createObjectURL and then a
  // click on an <a download> (saveBlob), so wrapping the first before any
  // script runs sees each export as a blob. The click still happens, but
  // its default action, the download, is cancelled: the browser already
  // denies downloads (openBrowser), and this keeps a file off the disk
  // even where that setting is not honored.
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => {
      window.__blobs = [];
      const real = URL.createObjectURL;
      URL.createObjectURL = function (obj) { if (obj instanceof Blob) window.__blobs.push(obj); return real.apply(this, arguments); };
      const click = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () {
        if (this.hasAttribute("download")) this.addEventListener("click", (e) => e.preventDefault(), { once: true });
        return click.apply(this, arguments);
      };
    })();`,
  });
  const close = async () => {
    closeSocket();
    await fetch(`http://127.0.0.1:${port}/json/close/${info.id}`).catch(() => {});
  };
  return { send, evaluate, waitFor, navigate, close };
}

// --- What the page is asked ------------------------------------------------

// The canvas as a hash and a count of distinct colors (up to 8), with its
// size and the size the composition asks for. A canvas the app has never
// sized is the element's default 300x150.
const CANVAS = `(() => {
  const c = document.getElementById("preview");
  const o = readOptions();
  if (!c || !c.width || !c.height) return { colors: 0, hash: 0, w: 0, h: 0, ow: o.width, oh: o.height };
  const px = new Uint32Array(c.getContext("2d").getImageData(0, 0, c.width, c.height).data.buffer);
  const seen = new Set();
  let h = 2166136261;
  for (let i = 0; i < px.length; i++) { h = Math.imul(h ^ px[i], 16777619) >>> 0; if (seen.size < 8) seen.add(px[i]); }
  return { colors: seen.size, hash: h, w: c.width, h: c.height, ow: o.width, oh: o.height };
})()`;
const DRAWN = `(() => { const c = ${CANVAS}; return c.w === c.ow && c.h === c.oh && !(c.w === 300 && c.h === 150); })()`;
const colorsText = (c) => `${c.colors}${c.colors >= 8 ? "+" : ""} colors`;

// The composition as the app itself writes it into a link.
const COMPOSITION = `encodeCompact(snapshotForSharing())`;

// A GIF's block structure, walked rather than searched: the header, the
// logical screen descriptor and its global color table, then extensions
// and images, each run of data sub-blocks skipped by its length bytes,
// to the 0x3B trailer. Searching for a graphic control extension's bytes
// (21 F9 04) also finds them inside compressed pixel data. Runs in the
// page, on the blob, so a file of several megabytes never crosses the
// socket.
function parseGif(bytes) {
  const n = bytes.length;
  if (n < 13) return { images: 0, trailer: false, error: "shorter than a header" };
  const sig = String.fromCharCode(...bytes.subarray(0, 6));
  if (sig !== "GIF89a" && sig !== "GIF87a") return { images: 0, trailer: false, error: `header ${JSON.stringify(sig)}` };
  let p = 13;
  if (bytes[10] & 0x80) p += 3 * (1 << ((bytes[10] & 7) + 1));
  const subBlocks = () => {
    while (p < n && bytes[p] !== 0) p += bytes[p] + 1;
    p += 1;
  };
  let images = 0;
  while (p < n) {
    const b = bytes[p];
    if (b === 0x3b) {
      const extra = n - p - 1;
      return { images, trailer: true, error: extra ? `${extra} bytes after the trailer` : null };
    }
    if (b === 0x21) {
      p += 2;
      subBlocks();
    } else if (b === 0x2c) {
      if (p + 10 > n) break;
      const packed = bytes[p + 9];
      p += 10;
      if (packed & 0x80) p += 3 * (1 << ((packed & 7) + 1));
      p += 1; // LZW minimum code size
      subBlocks();
      images++;
    } else {
      return { images, trailer: false, error: `unexpected byte 0x${b.toString(16)} at ${p}` };
    }
  }
  return { images, trailer: false, error: "no trailer: the file ends mid-block" };
}

// Presses an export button and waits for the file it hands over. Returns
// its type, its size and the first bytes, which name the format, and for
// a GIF its structure.
const exportFile = (id, type, ms) => `(async () => {
  window.__blobs = [];
  document.getElementById(${JSON.stringify(id)}).click();
  for (const end = performance.now() + ${ms}; performance.now() < end; await new Promise((r) => setTimeout(r, 100))) {
    const blob = window.__blobs.find((b) => b.type === ${JSON.stringify(type)});
    if (!blob) continue;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return { type: blob.type, size: blob.size, head: String.fromCharCode(...bytes.subarray(0, 6)),
      gif: blob.type === "image/gif" ? (${parseGif})(bytes) : null,
      others: window.__blobs.filter((b) => b !== blob).map((b) => b.type) };
  }
  return { type: null, others: window.__blobs.map((b) => b.type) };
})()`;

// A GIF export, still or moving, disables all three export buttons and
// holds draws off with gifExporting until it finishes. All of it must come
// back, or the page is stuck.
const RELEASED = `!gifExporting && ["downloadPng", "downloadSvg", "downloadGif"].every((id) => !document.getElementById(id).disabled)`;

const setControl = (id, value) => `(() => {
  const el = document.getElementById(${JSON.stringify(id)});
  el.value = ${JSON.stringify(value)};
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  return el.value;
})()`;

// --- The run ---------------------------------------------------------------

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? `: ${detail}` : ""}`);
}

// The app opens on a random composition, and Random can roll a density
// that smoothing erases, leaving one color on a working page. Comparing
// two of those would prove nothing, so a step that needs a picture rolls
// until it has one, a bounded number of times.
const REROLLS = 10;
async function ensurePicture(page, step) {
  let canvas = await page.evaluate(CANVAS);
  let rolls = 0;
  while (canvas.colors <= 1 && rolls < REROLLS) {
    await page.evaluate(`document.getElementById("randomizeBtn").click()`);
    await sleep(300);
    rolls++;
    canvas = await page.evaluate(CANVAS);
  }
  check(`${step}: composition has more than one color`, canvas.colors > 1,
    `${colorsText(canvas)}${rolls ? ` after ${rolls} reroll${rolls > 1 ? "s" : ""}` : ""}`);
  return canvas;
}

async function run(port, appUrl) {
  const page = await openTab(port, "page");
  const t0 = Date.now();
  await page.navigate(appUrl);
  // The first paint follows load by a frame or two. Drawn means the app
  // sized the canvas to its composition; what the composition holds is
  // up to the dice.
  const drawn = await page.waitFor(DRAWN, 10000);
  let canvas = await page.evaluate(CANVAS);
  check("load: canvas drawn", drawn,
    `${canvas.w}x${canvas.h} for a ${canvas.ow}x${canvas.oh} composition, ${colorsText(canvas)}, ${Date.now() - t0}ms`);
  if (!drawn) return page;

  // Random, through the button.
  canvas = await ensurePicture(page, "random");
  const before = { link: await page.evaluate(COMPOSITION), hash: canvas.hash };
  await page.evaluate(`document.getElementById("randomizeBtn").click()`);
  await sleep(300);
  const after = { link: await page.evaluate(COMPOSITION), hash: (await page.evaluate(CANVAS)).hash };
  check("random: composition changed", after.link !== before.link && after.hash !== before.hash,
    `link ${after.link !== before.link ? "changed" : "SAME"}, canvas ${after.hash !== before.hash ? "changed" : "SAME"}`);

  // The share link, built the way the Copy Link button builds it. The
  // button itself goes to the clipboard, which a headless page may not
  // write, and its fallback is a prompt that would wait forever. Both
  // ends must hold a picture, or two blank canvases would match.
  await ensurePicture(page, "share link");
  const share = await page.evaluate(`buildShareLink()`);
  const sentCanvas = await page.evaluate(CANVAS);
  const sent = { link: await page.evaluate(COMPOSITION), hash: sentCanvas.hash };
  const fresh = await openTab(port, "link");
  await fresh.navigate(share.url);
  const arrived = await fresh.waitFor(`${DRAWN} && (${CANVAS}).colors > 1`, 10000);
  const gotCanvas = await fresh.evaluate(CANVAS);
  const got = { link: await fresh.evaluate(COMPOSITION), hash: gotCanvas.hash };
  check("share link: reopens the same composition",
    arrived && sentCanvas.colors > 1 && gotCanvas.colors > 1 && got.link === sent.link && got.hash === sent.hash,
    `${share.url.length - share.url.indexOf("?")} char query, ${arrived ? "drawn" : "NOT DRAWN within 10s"}, ` +
    `${colorsText(sentCanvas)} sent and ${colorsText(gotCanvas)} opened, state ${got.link === sent.link ? "same" : "DIFFERENT"}, canvas ${got.hash === sent.hash ? "same" : "DIFFERENT"}`);
  await fresh.close();
  await page.send("Page.bringToFront");

  // The three exports. A still GIF first, with Motion at None, which is
  // one frame.
  await ensurePicture(page, "export");
  const want = [
    ["downloadPng", "image/png", "\x89PNG", 10000],
    ["downloadSvg", "image/svg+xml", "<svg", 10000],
    ["downloadGif", "image/gif", "GIF89a", 20000],
  ];
  for (const [id, type, magic, ms] of want) {
    const file = await page.evaluate(exportFile(id, type, ms));
    const released = await page.waitFor(RELEASED, 10000);
    const isGif = type === "image/gif";
    const ok = file.type === type && file.size > 0 && file.head.startsWith(magic) && released &&
      (!isGif || (file.gif.trailer && !file.gif.error && file.gif.images === 1));
    check(`export ${id.slice(8).toLowerCase()}${isGif ? " (still)" : ""}`, ok,
      (file.type ? `${file.type}, ${file.size} bytes` +
        (isGif ? `, ${file.gif.images} of 1 frame, trailer ${file.gif.trailer ? "present" : "MISSING"}${file.gif.error ? `, ${file.gif.error}` : ""}` : "")
        : `no ${type} blob within ${ms / 1000}s (saw ${JSON.stringify(file.others)})`) +
      (released ? "" : ", buttons NOT RELEASED within 10s"));
  }

  // A moving GIF: Pulse on the fastest Speed (one second a cycle), so the
  // export records 25 frames at the default size and finishes in seconds.
  // Motion alone is one pass, so the file holds exactly the planned frames.
  await page.evaluate(setControl("motion", "pulse"));
  const speedMin = await page.evaluate(`document.getElementById("speed").min`);
  await page.evaluate(setControl("speed", speedMin));
  const plan = await page.evaluate(`exportPlan()`);
  const planned = plan.beats * plan.frames;
  const t1 = Date.now();
  const gif = await page.evaluate(exportFile("downloadGif", "image/gif", 60000));
  const released = await page.waitFor(RELEASED, 10000);
  const moved = gif.type === "image/gif" && gif.size > 0 && gif.head === "GIF89a" && released &&
    gif.gif.trailer && !gif.gif.error && planned > 1 && gif.gif.images === planned;
  check("export gif (moving)", moved,
    (gif.type ? `${gif.type}, ${gif.size} bytes, ${gif.gif.images} of ${planned} planned frames, ${plan.cycleMs}ms cycle, ` +
      `trailer ${gif.gif.trailer ? "present" : "MISSING"}${gif.gif.error ? `, ${gif.gif.error}` : ""}, ${Date.now() - t1}ms`
      : `no image/gif blob within 60s (saw ${JSON.stringify(gif.others)})`) +
    (released ? "" : ", export NOT FINISHED within 10s"));
  return page;
}

// Closing Chrome. A SIGKILL leaves its helper processes writing into the
// profile while it is being removed, and one run in six failed with
// ENOTEMPTY after every check had passed. So Chrome is asked to close
// over the protocol and given time to exit, and only then killed.
let chrome, server, profile, browser;
let stopping = null;
const stop = () => stopping ||= (async () => {
  // A binary that never started has no pid, and may never emit 'exit'
  // to wait for.
  if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
    // Stopped during startup there is no socket to ask over yet, so it
    // gets SIGTERM, which Chrome also treats as a request to close.
    if (browser) await Promise.race([browser.send("Browser.close").catch(() => {}), sleep(2000)]);
    else chrome.kill("SIGTERM");
    if (!(await exited(chrome, 5000))) {
      chrome.kill("SIGKILL");
      await exited(chrome, 5000);
    }
  }
  browser?.close();
  if (server) server.close();
  // Removing a temporary profile is housekeeping, not a check: if a
  // straggler still holds it after the retries, say so and move on.
  if (profile) {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
    } catch (err) {
      console.log(`note: could not remove ${profile}: ${err.code || err.message}`);
    }
  }
})();
process.on("SIGINT", () => stop().finally(() => process.exit(130)));
process.on("SIGTERM", () => stop().finally(() => process.exit(143)));
// A hung page must not hold a CI runner for its full timeout.
const watchdog = setTimeout(() => {
  console.log("FAIL timed out after 180s");
  stop().finally(() => process.exit(1));
}, 180000);

try {
  server = await serve();
  profile = mkdtempSync(join(tmpdir(), "flield-smoke-"));
  const launched = await launch(profile, (proc) => { chrome = proc; });
  browser = await openBrowser(launched.port);
  const appUrl = `http://127.0.0.1:${server.address().port}/`;
  console.log(`serving ${ROOT} at ${appUrl}`);
  const page = await run(launched.port, appUrl);
  // Let anything the last step queued land before reading the errors.
  await sleep(500);
  await page.close();
} catch (err) {
  check("run", false, err.message);
} finally {
  check("no uncaught exceptions or console errors", errors.length === 0,
    errors.length ? `\n  ${errors.join("\n  ")}` : "");
  clearTimeout(watchdog);
  await stop();
}
const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `smoke: ${failed} of ${results.length} checks failed` : `smoke: all ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
