#!/usr/bin/env node
/**
 * Operators' logos and a check of what we say about them, from data/operators.json.
 *
 *   npm run operators:logos              download each logoSource we don't have yet
 *   npm run operators:logos -- --all     download every one again
 *   npm run operators:logos -- --marks   download each operator's square icon (markSource), or find one: the
 *                                        home screen icon its own site names
 *   npm run operators:logos -- --check   instead, look for each base, email, phone and review link on
 *                                        the page named as its source, and suggest logos where none is set
 *
 * A logo is trimmed, shrunk and saved as public/logos/<slug>.webp, and data/operator-logos.json records
 * its size and the colour it needs behind it (many are white, made for a dark header). Each also gets a
 * one-colour white copy for the footer's moving row. A logo the owner sent us is a file in
 * scripts/operators/supplied, named by logoFile or markFile instead of a source page.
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

const SUPPLIED = path.join(WEB, "scripts", "operators", "supplied");
const save = async (name, data) => {
  const file = `${name}-${createHash("sha256").update(data).digest("hex").slice(0, 8)}.webp`;
  await writeFile(path.join(OUT, file), data);
  return `/logos/${file}`;
};

async function original(url) {
  const res = await get(url);
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/image|octet-stream/.test(type)) throw new Error(`${res.status} ${type}`);
  return Buffer.from(await res.arrayBuffer());
}

// The logo in white alone: the further a pixel is from the logo's background, the more solid it is.
async function inWhite(image, background) {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const bg = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16));
  const far = [];
  for (let i = 0; i < data.length; i += 4) far.push((data[i + 3] / 255) * Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]));
  // a pale or grey logo is as white as a black one; faint noise in the background is nothing
  const strong = far.filter((d) => d > 40).sort((a, b) => a - b);
  const full = Math.max(60, (strong[Math.floor(strong.length * 0.5)] ?? 255) * 0.9);
  for (let i = 0; i < data.length; i += 4) {
    const solid = Math.min(1, Math.max(0, (far[i / 4] - 12) / (full - 12)));
    data.set([255, 255, 255, Math.round(solid * 255)], i);
  }
  return sharp(data, { raw: info }).trim({ background: "#ffffff00", threshold: 20 }).webp({ quality: 90, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
}

async function download(slug) {
  const { logoSource, logoFile } = profiles[slug];
  const source = logoFile ?? logoSource;
  const opened = sharp(logoFile ? await readFile(path.join(SUPPLIED, logoFile)) : await original(logoSource), { density: 300 });
  // cut to its edges: the page gives every logo the same margin, in the logo's own background colour
  const { data, info } = await opened.trim({ threshold: 24 }).resize({ ...MAX, fit: "inside", withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
  logos[slug] = { ...logos[slug], file: await save(slug, data), width: info.width, height: info.height, background: await backdrop(data), source };
  await whiten(slug, data);
  console.log(`ok    ${slug} ${info.width}x${info.height} on ${logos[slug].background}`);
}

async function whiten(slug, image) {
  const { data, info } = await inWhite(image, logos[slug].background);
  logos[slug].white = { file: await save(`${slug}-white`, data), width: info.width, height: info.height };
}

// The square icon a site names for phones' home screens, biggest first; its plain favicon only when it's big enough.
async function findMark(website) {
  const res = await get(website);
  if (!res.ok) throw new Error(`site not read (${res.status})`);
  const html = await res.text();
  const tags = [...html.matchAll(/<link\b[^>]*>/gi)].map(([t]) => t).filter((t) => /rel=["']?[^"'>]*(apple-touch-icon|icon)/i.test(t) && !/mask-icon/i.test(t));
  const found = tags
    .map((t) => ({ href: t.match(/href=["']?([^"'\s>]+)/i)?.[1], touch: /apple-touch/i.test(t), size: Number(t.match(/sizes=["']?(\d+)/i)?.[1] ?? 0) }))
    .filter((t) => t.href && !t.href.startsWith("data:"))
    .sort((a, b) => Number(b.touch) - Number(a.touch) || b.size - a.size)
    .map((t) => new URL(t.href.replaceAll("&amp;", "&"), res.url).href);
  return [...new Set([...found, new URL("/apple-touch-icon.png", res.url).href])];
}

// Every square is filled to the same extent: the icon's own margin goes and an even one is added in its
// background colour. An icon that fills its square already loses its outermost edge instead.
const MARK = 112;
async function squared(image, whole = true) {
  const background = await backdrop(image);
  const flat = await sharp(image).flatten({ background }).png().toBuffer();
  const { width, height } = await sharp(flat).metadata();
  const { data } = await sharp(flat).trim({ background, threshold: 30 }).toBuffer({ resolveWithObject: true }).catch(() => ({ data: flat }));
  if (whole && (await fillsSquare(flat, background))) {
    const edge = Math.round(width * 0.05);
    return sharp(flat).extract({ left: edge, top: edge, width: width - 2 * edge, height: height - 2 * edge }).resize(MARK, MARK, { fit: "cover" }).webp({ quality: 90 }).toBuffer();
  }
  const pad = Math.round(MARK * 0.1);
  const inner = await sharp(data).resize(MARK - 2 * pad, MARK - 2 * pad, { fit: "contain", background }).png().toBuffer();
  return sharp(inner).extend({ top: pad, bottom: pad, left: pad, right: pad, background }).webp({ quality: 90 }).toBuffer();
}

// whether a picture runs to its edges: most of its border isn't the background colour
async function fillsSquare(flat, background) {
  const { data, info } = await sharp(flat).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bg = [1, 3, 5].map((i) => parseInt(background.slice(i, i + 2), 16));
  const spots = Array.from({ length: 20 }, (_, i) => (i + 0.5) / 20).flatMap((t) => [[t, 0.02], [t, 0.98], [0.02, t], [0.98, t]]);
  const other = spots.filter(([x, y]) => {
    const i = (Math.floor(y * info.height) * info.width + Math.floor(x * info.width)) * 3;
    return Math.hypot(data[i] - bg[0], data[i + 1] - bg[1], data[i + 2] - bg[2]) > 60;
  });
  return other.length > spots.length * 0.6;
}

async function mark(slug) {
  const { markSource, markFile, markCrop, website } = profiles[slug];
  const keep = async (image, source, whole) => {
    logos[slug] = { ...logos[slug], mark: { file: await save(`${slug}-mark`, await squared(image, whole)), source } };
  };
  // no icon on their site, but a symbol in the logo we have: [left, top, width, height] in that file
  if (markCrop) {
    const [left, top, width, height] = markCrop;
    const whole = await sharp(path.join(WEB, "public", logos[slug].file)).flatten({ background: logos[slug].background }).png().toBuffer();
    await keep(await sharp(whole).extract({ left, top, width, height }).png().toBuffer(), logos[slug].source, false);
    return console.log(`ok    ${slug} mark from its logo`);
  }
  const tries = markFile ? [markFile] : markSource ? [markSource] : await findMark(website);
  const why = [];
  for (const source of tries) {
    try {
      const image = await sharp(markFile ? await readFile(path.join(SUPPLIED, markFile)) : await original(source), { density: 300 }).png().toBuffer();
      const { width, height } = await sharp(image).metadata();
      if (Math.min(width, height) < 64 || Math.max(width, height) / Math.min(width, height) > 1.15) throw new Error(`${width}x${height}`);
      await keep(image, source);
      console.log(`ok    ${slug} mark ${width}x${height} ${source}`);
      return;
    } catch (e) {
      why.push(`${source} ${e.message}`);
    }
  }
  console.log(`none  ${slug} ${why.join(" | ")}`);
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
  const all = process.argv.includes("--all");
  const fail = (slug) => (e) => console.log(`FAIL  ${slug} ${e.message}`);
  if (process.argv.includes("--marks")) {
    // "none" in markSource: we looked, and the site has no icon that stands for the operator
    await each(slugs.filter((s) => profiles[s].markSource !== "none" && (all || !logos[s]?.mark)), (slug) => mark(slug).catch(fail(slug)));
  } else {
    await each(slugs.filter((s) => (profiles[s].logoFile ?? profiles[s].logoSource) && (all || logos[s]?.source !== (profiles[s].logoFile ?? profiles[s].logoSource))), (slug) => download(slug).catch(fail(slug)));
    // a logo we already have only needs its white copy
    await each(slugs.filter((s) => logos[s]?.file && !logos[s].white), async (slug) => whiten(slug, await readFile(path.join(WEB, "public", logos[slug].file))));
  }
  await writeFile(LOGOS, JSON.stringify(Object.fromEntries(Object.entries(logos).sort()), null, 2) + "\n");
}
