import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import site from './site.config.mjs';
import externalLinks from './src/lib/external-links.mjs';

export default defineConfig({
  site: `https://${site.domain}`,
  // 全站地址统一带尾斜杠：/slug/
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  markdown: {
    // 正文里的外链一律当推广链接处理
    processor: satteri({ hastPlugins: [externalLinks({ domain: site.domain })] }),
  },
  devToolbar: { enabled: false },
});
