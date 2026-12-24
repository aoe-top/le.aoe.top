import type { APIRoute } from 'astro';
import { formatDate, getOffers, pageUrl } from '../lib/offers';

// sitemap.xml：首页加每条已发布的推广，lastmod 取 frontmatter 的 updated。
export const GET: APIRoute = async () => {
  const offers = await getOffers();
  const latest = offers[0]?.data.updated; // getOffers 按 updated 倒序
  const urls = [
    { loc: pageUrl('/'), lastmod: latest },
    ...offers.map((offer) => ({ loc: pageUrl(`/${offer.id}/`), lastmod: offer.data.updated })),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      ({ loc, lastmod }) =>
        `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${formatDate(lastmod)}</lastmod>` : ''}</url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
