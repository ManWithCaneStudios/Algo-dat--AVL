/*
 * Builds the hand-in version of the game: abgabe/AVL-Tutorial/ with an index.html that runs with a
 * double-click (no server, no Node.js, works offline), plus abgabe/AVL-Tutorial.zip.
 *
 *   npm run build:abgabe
 *
 * It bundles the same pages and components as the website. Only the parts that need the Next.js
 * server are replaced (scripts/abgabe/shims): pages are chosen by the part after "#", links and
 * pictures become plain HTML, and every visit draws its numbers in the browser.
 */
import { build, transform } from "esbuild";
import { compile } from "tailwindcss";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "src");
const here = path.join(root, "scripts", "abgabe");
const outRoot = path.join(root, "abgabe");
const out = path.join(outRoot, "AVL-Tutorial");
/** Everything except index.html and LIESMICH.txt sits in this folder next to them. */
const DATA = "daten";
const data = path.join(out, DATA);
/** Browsers that run Tailwind CSS v4; nested CSS is flattened for the older ones among them. */
const TARGET = ["chrome111", "edge111", "firefox128", "safari16.4"];

const started = Date.now();
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(data, { recursive: true });

// ── Pictures, sounds, icon ──
fs.cpSync(path.join(root, "public", "assets"), path.join(data, "assets"), { recursive: true });
fs.copyFileSync(path.join(src, "app", "favicon.ico"), path.join(data, "favicon.ico"));
const hasFfmpeg = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
/** Recordings that were WAV and are MP3 in the hand-in (much smaller). */
const converted = new Set();
function copyAudio(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    if (entry.isDirectory()) { copyAudio(source, path.join(to, entry.name)); continue; }
    if (!/\.(mp3|wav|ogg|m4a)$/i.test(entry.name)) continue;
    if (hasFfmpeg && /\.wav$/i.test(entry.name)) {
      const name = entry.name.replace(/\.wav$/i, "");
      const result = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", source, "-codec:a", "libmp3lame", "-q:a", "4", path.join(to, `${name}.mp3`)]);
      if (result.status === 0) { converted.add(name); continue; }
    }
    fs.copyFileSync(source, path.join(to, entry.name));
  }
}
copyAudio(path.join(root, "public", "audio"), path.join(data, "audio"));

// ── JavaScript ──
const SHIMS = { "next/link": "link.tsx", "next/image": "image.tsx", "next/navigation": "navigation.ts" };
const handIn = {
  name: "abgabe",
  setup(bundle) {
    bundle.onResolve({ filter: /^next\/(link|image|navigation)$/ }, args => ({ path: path.join(here, "shims", SHIMS[args.path]) }));
    bundle.onResolve({ filter: /(^|\/)TutorialSession$/ }, () => ({ path: path.join(here, "shims", "tutorial-session.tsx") }));
    bundle.onResolve({ filter: /(^|\/)restart-tutorial$/ }, () => ({ path: path.join(here, "shims", "restart-tutorial.ts") }));
    // Imported pictures (cat-appearance.ts): the file in daten/assets with its size.
    bundle.onResolve({ filter: /\.png$/ }, args => ({ path: path.resolve(args.resolveDir, args.path), namespace: "picture" }));
    bundle.onLoad({ filter: /.*/, namespace: "picture" }, args => {
      const png = fs.readFileSync(args.path);
      const picture = { src: `${DATA}/assets/${path.basename(args.path)}`, width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
      return { contents: `export default ${JSON.stringify(picture)};`, loader: "js" };
    });
    // "/assets/…" and "/audio/…" point to the server root; next to index.html they live in daten/.
    bundle.onLoad({ filter: /[\\/]src[\\/].*\.tsx?$/ }, args => {
      const code = fs.readFileSync(args.path, "utf8")
        .replace(/(["'`])\/(assets|audio)\//g, `$1${DATA}/$2/`)
        .replace(/(audio\/tutorial\/[\w./-]+?)\.wav\b/g, (match, file) => converted.has(path.basename(file)) ? `${file}.mp3` : match);
      return { contents: code, loader: args.path.endsWith("x") ? "tsx" : "ts" };
    });
  },
};
await build({
  entryPoints: [path.join(here, "main.tsx")],
  outfile: path.join(data, "app.js"),
  bundle: true,
  format: "iife",
  platform: "browser",
  target: TARGET,
  jsx: "automatic",
  minify: true,
  legalComments: "external",
  tsconfig: path.join(root, "tsconfig.json"),
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [handIn],
  logLevel: "warning",
});

// ── CSS: Tailwind as in the website, plus the Nunito font ──
const require = createRequire(import.meta.url);
const tailwindDir = path.dirname(require.resolve("tailwindcss/package.json"));
const compiler = await compile(fs.readFileSync(path.join(src, "app", "globals.css"), "utf8"), {
  base: path.join(src, "app"),
  async loadStylesheet(id, base) {
    const file = id === "tailwindcss" ? path.join(tailwindDir, "index.css")
      : id.startsWith("tailwindcss/") ? path.join(tailwindDir, id.slice("tailwindcss/".length))
        : path.resolve(base, id);
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, "utf8") };
  },
  async loadModule(id) { throw new Error(`Tailwind-Plugins werden im Abgabe-Build nicht unterstützt: ${id}`); },
});
/** Every word in the sources may be a class name; Tailwind keeps only the real ones. */
const candidates = new Set();
function scan(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) scan(file);
    else if (/\.(tsx?|css)$/.test(entry.name)) for (const word of fs.readFileSync(file, "utf8").split(/[\s"'`{};]+/)) if (word) candidates.add(word);
  }
}
scan(src);
scan(here);
// Same file for every weight (variable font), embedded so that it also loads from a file:// page.
const font = (file, range) => `@font-face{font-family:Nunito;font-style:normal;font-weight:200 1000;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(here, "fonts", file)).toString("base64")}) format("woff2");unicode-range:${range}}`;
const fonts = [
  font("nunito-latin-ext.woff2", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"),
  font("nunito-latin.woff2", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"),
  ":root{--font-nunito:Nunito}",
].join("\n");
const css = await transform(`${fonts}\n${compiler.build([...candidates])}`, { loader: "css", minify: true, target: TARGET });
fs.writeFileSync(path.join(data, "app.css"), css.code);

// ── index.html and a short guide ──
fs.writeFileSync(path.join(out, "index.html"), `<!doctype html>
<html lang="de" class="h-full antialiased">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AVL Tutorial</title>
<meta name="description" content="Interaktives Tutorial zu AVL-Bäumen">
<link rel="icon" href="${DATA}/favicon.ico">
<link rel="stylesheet" href="${DATA}/app.css">
<script src="${DATA}/app.js" defer></script>
</head>
<body class="min-h-full flex flex-col font-sans">
<div id="root" style="display:contents"></div>
<noscript><p style="margin:2rem;font-family:sans-serif">Bitte JavaScript aktivieren, um das AVL Tutorial zu spielen.</p></noscript>
</body>
</html>
`);
fs.writeFileSync(path.join(out, "LIESMICH.txt"), `AVL Tutorial – Lernspiel zu Suchbäumen und AVL-Bäumen
======================================================

So startest du das Spiel
1. Die ZIP-Datei vollständig entpacken. Nicht direkt aus der ZIP-Datei heraus öffnen.
2. Im entpackten Ordner doppelt auf „index.html“ klicken. Das Spiel öffnet sich im Browser.

Es braucht keine Installation und keine Internetverbindung.
Empfohlen: ein aktueller Chrome, Edge, Firefox oder Safari, am besten im Vollbild
(F11 unter Windows und Linux, Control + Cmd + F unter macOS).

Gut zu wissen
- Musik und Sprachausgabe starten erst nach dem ersten Klick (eine Regel der Browser).
  Lautstärke, Musik und Stimme lassen sich in den Einstellungen ändern.
- Spielstand und Einstellungen speichert der Browser. Unter Einstellungen → Fortschritt
  lassen sich alle Level freischalten oder der Fortschritt zurücksetzen.
- Im Ordner „${DATA}“ liegen Programm, Bilder und Töne. index.html und „${DATA}“ müssen
  zusammen im selben Ordner bleiben.

Schrift: Nunito (SIL Open Font License 1.1). Symbole: Lucide (ISC-Lizenz).
Weitere Lizenzhinweise: ${DATA}/app.js.LEGAL.txt
`.replace(/\n/g, "\r\n"));

// ── ZIP (if the system has a tool for it) ──
const zip = path.join(outRoot, "AVL-Tutorial.zip");
fs.rmSync(zip, { force: true });
const zipped = process.platform === "win32"
  ? spawnSync("powershell", ["-NoProfile", "-Command", `Compress-Archive -Path '${out}' -DestinationPath '${zip}' -Force`], { stdio: "inherit" }).status === 0
  : spawnSync("zip", ["-qr", "-X", "AVL-Tutorial.zip", "AVL-Tutorial"], { cwd: outRoot, stdio: "inherit" }).status === 0;

function size(target) {
  const stat = fs.statSync(target);
  return stat.isDirectory() ? fs.readdirSync(target).reduce((sum, name) => sum + size(path.join(target, name)), 0) : stat.size;
}
const mb = bytes => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
console.log(`Abgabe gebaut in ${((Date.now() - started) / 1000).toFixed(1)} s: ${path.relative(root, out)} (${mb(size(out))})`);
if (converted.size) console.log(`${converted.size} WAV-Aufnahmen als MP3 gespeichert.`);
else if (!hasFfmpeg) console.log("Hinweis: ffmpeg nicht gefunden, WAV-Aufnahmen wurden unverändert kopiert.");
console.log(zipped ? `ZIP: ${path.relative(root, zip)} (${mb(fs.statSync(zip).size)})` : "Hinweis: ZIP konnte nicht erstellt werden. Bitte den Ordner selbst zippen.");
