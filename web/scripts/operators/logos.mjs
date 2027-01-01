#!/usr/bin/env node
/**
 * Operators' logos and a check of what we say about them, from data/operators.json.
 *
 *   npm run operators:logos              download each logoSource we don't have yet
 *   npm run operators:logos -- --all     download every one again
 *   npm run operators:logos -- --check   instead, look for each base, email, phone and review link on
 *                                        the page named as its source, and suggest logos where none is set
 *
 * A logo is trimmed, shrunk and saved as public/logos/<slug>.webp, and data/operator-logos.json records
 * its size and the colour it needs behind it (many are white, made for a dark header).
 * Run it where the operators' sites can be reached. Never work around a site's bot check.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { UA } from "../harvest/lib.mjs";

const WEB = path.dirname(path.dirname(path.dirname(new URL(import.meta.url).pathname)));
const PROFILES = path.join(WEB, "data", "operators.json");
const LOGOS = path.join(WEB, "data", "operator-logos.json");
const OUT = path.join(WEB, "public", "logos");
const MAX = { width: 480, height: 320 };
const INK = "#16233a";
const WHITE = "#ffffff";

const profiles = JSON.parse(await readFile(PROFILES, "utf8"));
const logos = JSON.parse(await readFile(LOGOS, "utf8").catch(() => "{}"));

const get = (url) => fetch(url, { headers: { "user-agent": UA, accept: "*/*" }, redirect: "follow", signal: AbortSignal.timeout(20_000) });

// a few at a time, so no site or laptop is hurried
async function each(items, work, size = 6) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { while (queue.length) await work(queue.shift()); }));
}

const hex = (r, g, b) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

// What goes behind a logo: its own background when it has one, else ink for a light logo, white for the rest.
async function backdrop(image) {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => data.subarray((y * info.width + x) * 4, (y * info.width + x) * 4 + 4);
  const corners = [at(0, 0), at(info.width - 1, 0), at(0, info.height - 1), at(info.width - 1, info.height - 1)];
  const close = corners.every((c) => c[3] > 250 && [0, 1, 2].every((i) => Math.abs(c[i] - corners[0][i]) < 12));
  if (close) return hex(...corners[0].subarray(0, 3));
  let light = 0;
  let seen = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    seen++;
    if (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2] > 200) light++;
  }
  return seen && light / seen > 0.6 ? INK : WHITE;
}

async function download(slug) {
  const source = profiles[slug].logoSource;
  const res = await get(source);
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/image|octet-stream/.test(type)) throw new Error(`${res.status} ${type}`);
  const original = Buffer.from(await res.arrayBuffer());
  const opened = sharp(original, { density: 300 });
  // an opaque logo keeps its own margin; a transparent one is cut to its edges
  const { hasAlpha } = await opened.metadata();
  const cut = hasAlpha ? opened.trim() : opened;
  const { data, info } = await cut.resize({ ...MAX, fit: "inside", withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
  const file = `${slug}-${hash}.webp`;
  await writeFile(path.join(OUT, file), data);
  logos[slug] = { file: `/logos/${file}`, width: info.width, height: info.height, background: await backdrop(data), source };
  console.log(`ok    ${slug} ${info.width}x${info.height} on ${logos[slug].background}`);
}

const digits = (s) => s.replace(/\D/g, "");
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Cloudflare swaps addresses for a hex code that any visitor's browser turns back
const shownEmails = (html) => [...html.matchAll(/(?:data-cfemail="|email-protection#)([0-9a-f]+)/g)].map(([, c]) => {
  const bytes = c.match(/../g).map((h) => parseInt(h, 16));
  return String.fromCharCode(...bytes.slice(1).map((b) => b ^ bytes[0]));
});

const pages = new Map();
function page(url) {
  if (!pages.has(url)) pages.set(url, get(url).then(async (r) => (r.ok ? r.text() : `!${r.status}`), (e) => `!${e.message}`));
  return pages.get(url);
}

async function check(slug) {
  const p = profiles[slug];
  const lines = [];
  const look = async (what, source, found) => {
    const html = await page(source);
    lines.push(html.startsWith("!") ? `  ${what}: page not read (${html.slice(1)}) ${source}` : `  ${what}: ${found(html) ? "found" : "NOT FOUND"} ${source}`);
  };
  if (p.base) await look(`base ${p.base}`, p.baseSource, (h) => plain(h).includes(plain(p.base.split(",")[0])));
  if (p.email) await look(`email ${p.email}`, p.emailSource ?? p.contactSource, (h) => plain(h).includes(p.email) || shownEmails(h).includes(p.email));
  if (p.phone) await look(`phone ${p.phone}`, p.contactSource, (h) => digits(h).includes(digits(p.phone).slice(-9)));
  for (const r of p.reviews ?? []) await look(`${r.site} link`, p.reviewsSource, (h) => h.replaceAll("&amp;", "&").includes(r.url));
  if (!p.logoSource) {
    const html = await page(p.website);
    const found = [...html.matchAll(/<(?:img|source|image)\b[^>]*>/gi)].map(([tag]) => tag).filter((t) => /logo|brand/i.test(t)).slice(0, 4);
    lines.push(`  no logo set; ${html.startsWith("!") ? `page not read (${html.slice(1)})` : "candidates:"}`, ...found.map((t) => `    ${t.slice(0, 400)}`));
  }
  console.log([slug, ...lines].join("\n"));
}

const slugs = Object.keys(profiles);
if (process.argv.includes("--check")) {
  await each(slugs, check);
} else {
  await mkdir(OUT, { recursive: true });
  const wanted = slugs.filter((s) => profiles[s].logoSource && (process.argv.includes("--all") || logos[s]?.source !== profiles[s].logoSource));
  await each(wanted, (slug) => download(slug).catch((e) => console.log(`FAIL  ${slug} ${e.message} ${profiles[slug].logoSource}`)));
  await writeFile(LOGOS, JSON.stringify(Object.fromEntries(Object.entries(logos).sort()), null, 2) + "\n");
}
