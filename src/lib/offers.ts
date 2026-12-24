import { getCollection, type CollectionEntry } from 'astro:content';
import site from '../../site.config.mjs';

export type Offer = CollectionEntry<'offers'>;
type OfferType = Offer['data']['offerTypes'][number];

// 开发模式（yarn dev）和草稿构建（yarn build:drafts）显示草稿；正式构建不显示。
export const showDrafts = import.meta.env.DEV || process.env.SHOW_DRAFTS === '1';

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// 首页、详情页 getStaticPaths、sitemap 都只用这一个函数取条目。
export async function getOffers(): Promise<Offer[]> {
  const entries = await getCollection('offers', ({ data }) => showDrafts || !data.draft);
  for (const entry of entries) {
    const file = (entry.filePath ?? '').split('/').pop()?.replace(/\.md$/, '');
    if (!file || !slugPattern.test(file) || file !== entry.id) {
      throw new Error(`文件名只能用小写字母、数字和连字符：${entry.filePath}`);
    }
  }
  return entries.sort(
    (a, b) => b.data.updated.valueOf() - a.data.updated.valueOf() || a.id.localeCompare(b.id),
  );
}

// 每种推广类型在标题里用的词。邀请类有码时叫「邀请码」，只有链接时叫「邀请链接」。
export function typeWords(data: Offer['data']): string[] {
  const word = (t: OfferType): string =>
    ({
      invite: data.code ? '邀请码' : '邀请链接',
      coupon: '优惠券',
      'promo-code': '优惠码',
      discount: '折扣码',
    })[t];
  return [...new Set(data.offerTypes.map(word))];
}

// H1：平台名在前，后接勾选的类型词，例如「某平台邀请码、优惠券」。
export function heading(data: Offer['data']): string {
  return data.platform + typeWords(data).join('、');
}

// <title>：seoTitle 优先；否则是 H1 加站名。
export function pageTitle(data: Offer['data']): string {
  return data.seoTitle ?? `${heading(data)} - ${site.name}`;
}

// meta keywords：keywords 优先；否则用「平台名 + 类型词」，最多 5 个。
export function metaKeywords(data: Offer['data']): string[] {
  const words = data.keywords ?? typeWords(data).map((w) => data.platform + w);
  return words.slice(0, 5);
}

export function pageUrl(path: string): string {
  return new URL(path, `https://${site.domain}`).href;
}

// 过期按北京时间算：expires 当天还有效，第二天起算过期。构建时判断，所以过期后要重新发布一次。
export function isExpired(data: Offer['data'], now = new Date()): boolean {
  return data.expires !== undefined && formatDate(now) > formatDate(data.expires);
}

// 日期统一按北京时间显示成 YYYY-MM-DD
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(date);
}
