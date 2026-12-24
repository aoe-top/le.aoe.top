#!/usr/bin/env node
// 构建后检查 dist/，有一项不过就以非 0 退出。
//   yarn build && yarn verify                 正式构建：草稿不能出现在 dist 里
//   yarn build:drafts && yarn verify:drafts   草稿构建：草稿也当作详情页逐页检查
// 只检查本站自己生成的 HTML，所以用正则解析就够了。
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import site from '../site.config.mjs';

const withDrafts = process.argv.includes('--drafts');
const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const origin = `https://${site.domain}`;
const errors = [];
const warnings = [];
const fail = (msg) => errors.push(msg);

if (!existsSync(dist)) {
  console.error('✗ 没有 dist/，先运行 yarn build');
  process.exit(1);
}

// ---------- 1. 发布到 GitHub Pages 必需的文件 ----------
const cnamePath = join(dist, 'CNAME');
if (!existsSync(cnamePath)) fail('dist/CNAME 不存在（应来自 public/CNAME）');
else if (readFileSync(cnamePath, 'utf8').replace(/\n$/, '') !== site.domain)
  fail(`dist/CNAME 的内容应该正好是一行 ${site.domain}`);
if (!existsSync(join(dist, '.nojekyll'))) fail('dist/.nojekyll 不存在（应来自 public/.nojekyll）');
if (!existsSync(join(dist, '_astro')) || !statSync(join(dist, '_astro')).isDirectory())
  fail('dist/_astro/ 不存在');
if (!existsSync(join(dist, '404.html'))) fail('dist/404.html 不存在');

// ---------- 2. 条目清单（直接读源文件，不依赖构建结果）----------
const offersDir = join(root, 'src/content/offers');
const entries = readdirSync(offersDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const text = readFileSync(join(offersDir, f), 'utf8');
    const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
    return { slug: f.slice(0, -3), draft: /^draft:\s*true\s*(#.*)?$/m.test(front) };
  });
const published = entries.filter((e) => withDrafts || !e.draft).map((e) => e.slug);
const hidden = entries.filter((e) => !withDrafts && e.draft).map((e) => e.slug);

// 列出 dist 里所有文本文件
const textExt = /\.(html|xml|txt|json|css|js|webmanifest)$/;
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)],
  );
const textFiles = walk(dist).filter((f) => textExt.test(f));
const read = (p) => readFileSync(join(dist, p), 'utf8');

// ---------- 3. 正式构建：草稿不能出现 ----------
for (const slug of hidden) {
  if (existsSync(join(dist, slug))) fail(`草稿 ${slug} 被发布了：dist/${slug}/ 存在`);
  for (const file of textFiles) {
    if (readFileSync(file, 'utf8').includes(`/${slug}/`))
      fail(`草稿 ${slug} 的地址出现在 ${relative(dist, file)} 里`);
  }
}

// ---------- 4. 通用的 <head> 解析 ----------
const unescape = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, attr, name) => {
  const m = html.match(new RegExp(`<meta ${attr}="${name}" content="([^"]*)"`));
  return m ? unescape(m[1]) : undefined;
};
const head = (html) => ({
  lang: html.match(/<html lang="([^"]*)"/)?.[1],
  title: unescape(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? ''),
  description: meta(html, 'name', 'description'),
  keywords: meta(html, 'name', 'keywords'),
  canonical: html.match(/<link rel="canonical" href="([^"]*)"/)?.[1],
  ogTitle: meta(html, 'property', 'og:title'),
  ogDescription: meta(html, 'property', 'og:description'),
  ogUrl: meta(html, 'property', 'og:url'),
  ogImage: meta(html, 'property', 'og:image'),
  twitterCard: meta(html, 'name', 'twitter:card'),
  twitterImage: meta(html, 'name', 'twitter:image'),
});
const jsonLdTypes = (html, where) => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (blocks.length === 0) fail(`${where}：没有 JSON-LD`);
  const nodes = [];
  for (const [, json] of blocks) {
    try {
      const data = JSON.parse(json);
      nodes.push(...(data['@graph'] ?? [data]));
    } catch {
      fail(`${where}：JSON-LD 不是合法 JSON`);
    }
  }
  for (const banned of ['Offer', 'Review', 'AggregateRating']) {
    if (blocks.some(([, json]) => json.includes(`"@type":"${banned}"`))) fail(`${where}：JSON-LD 里不应有 ${banned}`);
  }
  return nodes;
};
// 标题宽度：汉字算 1，其他字符算 0.5
const titleWidth = (s) => [...s].reduce((n, ch) => n + (/[\u2e80-\uffff]/.test(ch) ? 1 : 0.5), 0);

const checkHead = (html, where, path) => {
  const h = head(html);
  const url = `${origin}${path}`;
  if (h.lang !== 'zh-CN') fail(`${where}：<html lang> 应为 zh-CN`);
  if (!h.title) fail(`${where}：没有 <title>`);
  if (!h.description) fail(`${where}：没有 meta description`);
  if (h.canonical !== url) fail(`${where}：canonical 应为 ${url}，实际是 ${h.canonical}`);
  if (h.ogUrl !== url) fail(`${where}：og:url 应为 ${url}`);
  if (h.ogTitle !== h.title) fail(`${where}：og:title 和 <title> 不一致`);
  if (h.ogDescription !== h.description) fail(`${where}：og:description 和 description 不一致`);
  if (!h.ogImage?.startsWith(`${origin}/`)) fail(`${where}：og:image 应是本站绝对地址`);
  if (h.twitterCard !== 'summary_large_image' || !h.twitterImage) fail(`${where}：缺 Twitter 卡片标签`);
  if (h.keywords && h.keywords.split(',').length > 5) fail(`${where}：meta keywords 超过 5 个`);
  if (titleWidth(h.title) > 30) warnings.push(`${where}：<title> 约 ${titleWidth(h.title)} 个汉字宽，超过 30 可能被搜索结果截断`);
  // 不引用外部脚本、样式、字体和图片
  for (const [, tag, host] of html.matchAll(/<(script|link|img|source|iframe)\b[^>]*?\b(?:src|href|srcset)="https?:\/\/([^/"]+)/g)) {
    if (host !== site.domain) fail(`${where}：<${tag}> 引用了外部资源 ${host}`);
  }
  // 除 JSON-LD 外，只允许复制优惠码的脚本
  const scripts = [...html.matchAll(/<script\b(?![^>]*application\/ld\+json)[^>]*>/g)];
  if (scripts.length > 0 && !html.includes('data-copy-target')) fail(`${where}：页面带了复制优惠码以外的脚本`);
  return h;
};

const seen = { title: new Map(), description: new Map(), canonical: new Map() };
const remember = (h, where) => {
  for (const key of Object.keys(seen)) {
    const value = h[key];
    if (!value) continue;
    if (seen[key].has(value)) fail(`${where} 和 ${seen[key].get(value)} 的 ${key} 重复：${value}`);
    else seen[key].set(value, where);
  }
};

// ---------- 5. 首页 ----------
if (!existsSync(join(dist, 'index.html'))) fail('dist/index.html 不存在');
else {
  const html = read('index.html');
  remember(checkHead(html, '首页', '/'), '首页');
  const types = jsonLdTypes(html, '首页').map((n) => n['@type']);
  if (!types.includes('WebSite')) fail('首页：JSON-LD 缺 WebSite');
  const person = jsonLdTypes(html, '首页').find((n) => n['@type'] === 'Person');
  if (!person?.email) fail('首页：JSON-LD 缺带 email 的 Person');
  if (published.length > 0 && !types.includes('ItemList')) fail('首页：有条目时应输出 ItemList');
  if (published.length === 0) {
    if (types.includes('ItemList')) fail('首页：没有条目时不应输出 ItemList');
    if (!html.includes('内容整理中')) fail('首页：没有条目时应显示「内容整理中」');
  }
  if (!html.includes(`href="mailto:${site.email}"`)) fail('首页：缺联系邮箱');
  for (const slug of published) {
    if (!html.includes(`href="/${slug}/"`)) fail(`首页：没有链接到 /${slug}/`);
  }
}

// ---------- 6. 详情页 ----------
for (const slug of published) {
  const file = `${slug}/index.html`;
  const where = `/${slug}/`;
  if (!existsSync(join(dist, file))) {
    fail(`${where}：没有生成 dist/${file}`);
    continue;
  }
  const html = read(file);
  remember(checkHead(html, where, where), where);

  const nodes = jsonLdTypes(html, where);
  if (!nodes.some((n) => n['@type'] === 'WebPage' && n.dateModified)) fail(`${where}：JSON-LD 缺带 dateModified 的 WebPage`);
  if (!nodes.some((n) => n['@type'] === 'BreadcrumbList')) fail(`${where}：JSON-LD 缺 BreadcrumbList`);
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) fail(`${where}：应该正好有一个 <h1>`);

  // 推广按钮：sponsored、新窗口，旁边有「广告」
  const button = html.match(/<a\b[^>]*\bdata-offer-link\b[^>]*>[\s\S]*?<\/a>\s*<span class="ad-label">([^<]*)<\/span>/);
  if (!button) fail(`${where}：推广按钮旁边没有「广告」标签`);
  else {
    if (button[1] !== '广告') fail(`${where}：推广按钮旁的标签应为「广告」`);
    if (!/rel="sponsored nofollow noopener"/.test(button[0])) fail(`${where}：推广按钮缺 rel="sponsored nofollow noopener"`);
    if (!/target="_blank"/.test(button[0])) fail(`${where}：推广按钮没有在新窗口打开`);
  }
  // 所有外链（含正文）都要带 sponsored
  for (const [tag, host] of html.matchAll(/<a\b[^>]*\bhref="https?:\/\/([^/"?#]+)[^>]*>/g)) {
    if (host === site.domain) continue;
    if (!/\brel="[^"]*\bsponsored\b[^"]*"/.test(tag) || !/target="_blank"/.test(tag))
      fail(`${where}：外链缺 rel="sponsored …" 或 target="_blank"：${tag}`);
  }
}

// ---------- 7. sitemap.xml 和 robots.txt ----------
if (!existsSync(join(dist, 'sitemap.xml'))) fail('dist/sitemap.xml 不存在');
else {
  const xml = read('sitemap.xml');
  if (!xml.includes(`<loc>${origin}/</loc>`)) fail('sitemap.xml：缺首页');
  for (const slug of published) {
    if (!new RegExp(`<loc>${origin}/${slug}/</loc><lastmod>\\d{4}-\\d{2}-\\d{2}</lastmod>`).test(xml))
      fail(`sitemap.xml：缺 /${slug}/ 或它的 lastmod`);
  }
}
if (!existsSync(join(dist, 'robots.txt'))) fail('dist/robots.txt 不存在');
else if (!read('robots.txt').includes(`Sitemap: ${origin}/sitemap.xml`)) fail('robots.txt：Sitemap 行应指向 /sitemap.xml');

// ---------- 结果 ----------
for (const w of warnings) console.warn(`! ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`✗ ${e}`);
  console.error(`\n检查没通过：${errors.length} 个问题`);
  process.exit(1);
}
console.log(
  `✓ dist 检查通过（${withDrafts ? '草稿构建' : '正式构建'}）：${published.length} 个详情页` +
    (hidden.length ? `，${hidden.length} 个草稿未发布` : ''),
);
