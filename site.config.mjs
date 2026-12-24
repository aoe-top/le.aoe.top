// 全站配置：站名、域名、邮箱、搜索引擎验证码都在这里改。
// astro.config.mjs、页面和 scripts/check-dist.mjs 都读这个文件。
export default {
  // 站名，出现在页头、<title> 末尾和结构化数据里
  name: 'le.aoe.top',
  // 副标题，出现在页头和首页描述里
  tagline: '优惠码 · 优惠券 · 邀请链接',
  // 首页的 meta description
  description:
    'le.aoe.top 整理站长的平台邀请链接、优惠码、优惠券和折扣码，每条都标明最后核实日期，过期的会明显标出。',
  // 域名，不带协议和斜杠。改了这里，也要同步改 public/CNAME
  domain: 'le.aoe.top',
  // 联系邮箱，页脚「广告合作」和首页结构化数据里用
  email: 'xm@aoe.top',
  // 站长称呼，只出现在首页结构化数据（Person）里
  ownerName: 'le.aoe.top 站长',
  // 搜索引擎站点验证码，只填 content 里的值；留空就不输出对应的 <meta>
  verification: {
    google: '', // <meta name="google-site-verification">
    bing: '', // <meta name="msvalidate.01">
    baidu: '', // <meta name="baidu-site-verification">
  },
};
