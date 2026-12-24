// Sätteri（Astro 7 默认的 Markdown 处理器）的 hast 插件：
// 给正文里的外链加 rel="sponsored nofollow noopener" 和 target="_blank"。
// 正文里的外链大多是推广地址，统一按推广处理，省得漏标。
export default function externalLinks({ domain }) {
  const isExternal = (href) => {
    try {
      const url = new URL(href);
      return /^https?:$/.test(url.protocol) && url.hostname !== domain;
    } catch {
      return false; // 相对地址、锚点、mailto 等
    }
  };
  return {
    name: 'external-links',
    element: {
      filter: ['a'],
      visit(node, ctx) {
        if (!isExternal(String(node.properties?.href ?? ''))) return;
        ctx.setProperty(node, 'rel', ['sponsored', 'nofollow', 'noopener']);
        ctx.setProperty(node, 'target', '_blank');
      },
    },
  };
}
