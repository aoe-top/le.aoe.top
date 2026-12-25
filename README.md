# le.aoe.top

推广内容站：每条推广（邀请码、邀请链接、优惠券、优惠码、折扣码）一个页面，纯静态，发布在 GitHub Pages，地址 <https://le.aoe.top/>。

- 技术：Astro 7 + yarn 1.22.22，Node ≥ 24（推荐 24 LTS）。页面不带 JS，只有「复制优惠码」按钮有一小段脚本。
- 内容：`src/content/offers/` 下一个 Markdown 文件就是一条推广，文件名就是网址。
- 发布：合并到 `main` 后 GitHub Actions 自动构建、检查，再推到本仓库的 `gh-pages` 分支，Pages 从这个分支发布。

## 加一条内容

1. **先确认平台允许公开发码。** 很多平台的推广条款禁止把邀请码、优惠码贴到公开网站，或禁止在标题里用平台商标、投放「品牌词 + 优惠码」。加之前先读一遍该平台的推广规则。
2. **复制模板**：把 `templates/offer.md` 复制成 `src/content/offers/<slug>.md`。
   - `<slug>` 就是网址：`src/content/offers/foo-invite.md` → `https://le.aoe.top/foo-invite/`。
   - 只能用小写字母、数字和连字符（`a-z`、`0-9`、`-`），不能有中文、空格和大写，否则构建会报错。
   - 网址上线后尽量别改，改了旧地址会变成 404。
3. **放图标**：平台图标放进 `src/assets/icons/`（PNG、JPG、WebP 或 SVG，正方形，建议 128×128 以上）。frontmatter 里写相对路径：`icon: ../../assets/icons/foo.png`。图标要放本地，不要外链平台的图片。
4. **填字段**（见下表），写正文。
5. **本地预览**：

   ```sh
   yarn install      # 第一次
   yarn dev          # 打开 http://localhost:4321/ ，开发模式下草稿也显示
   ```

   看完按 `Ctrl+C` 关掉。
6. **发布前检查**：

   ```sh
   yarn build && yarn verify                  # 正式构建（不含草稿）
   yarn build:drafts && yarn verify:drafts    # 含草稿，逐页检查 SEO 标签
   ```

7. **发布**：确认没问题后把 `draft: true` 删掉（或改成 `false`），提交并合并到 `main`，Actions 会自动发布，一两分钟后线上更新。

### 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 一句话写清能领到什么，显示在首页卡片和详情页 H1 下面。 |
| `platform` | 是 | 平台名。详情页 H1 和网页标题都以它开头。 |
| `icon` | 是 | 本地图标路径，放在 `src/assets/icons/`。 |
| `description` | 是 | 介绍，70 字左右。显示在页面上，也是搜索结果里的描述。每条都要不一样。 |
| `url` | 是 | 推广地址（`http://` 或 `https://`）。页面上的按钮会带 `rel="sponsored nofollow noopener"`、新窗口打开，旁边标「广告」。 |
| `offerTypes` | 是 | 多选：`invite` 邀请码/邀请链接、`coupon` 优惠券、`promo-code` 优惠码、`discount` 折扣码。**只勾平台真的有的。** 网页标题只用勾选的词。 |
| `updated` | 是 | 最后一次核实还有效的日期，如 `2027-01-15`。显示在页面上，也是 sitemap 的 `lastmod`。 |
| `code` | 否 | 码。页面上显示，可一键复制。`invite` 有码时标题叫「邀请码」，没码时叫「邀请链接」。 |
| `aliases` | 否 | 平台别名列表，页面上显示成「也叫：…」，方便用别名搜的人找到。 |
| `keywords` | 否 | 最多 5 个，只写本页真实相关的词，输出到 `<meta name="keywords">`。不填就用「平台名 + 勾选的类型词」。 |
| `seoTitle` | 否 | 自定义的完整网页标题（`<title>`），替换默认标题，H1 不变。站名要的话自己写上。 |
| `expires` | 否 | 有效期，如 `2027-03-31`。过了这天（北京时间），页面上介绍下方会显示醒目的「已过期」提示。 |
| `ogImage` | 否 | 分享图（1200×630），本地路径。不填用站点默认分享图。 |
| `draft` | 否 | `true` 时正式构建不发布，首页、sitemap 里都没有。 |

默认标题的样子：`平台名` + 勾选的类型词 + ` - le.aoe.top`，例如 `某平台邀请码、优惠券 - le.aoe.top`。整个标题尽量在 30 个汉字以内，太长会被搜索结果截断（`yarn verify` 会提示）。

「已过期」是在构建时判断的。码过期后重新发布一次（Actions 页面手动运行 `Build and deploy`，或随下次改动一起发布），页面才会显示过期。

### 正文怎么写

正文是普通 Markdown，支持标题、列表、表格、代码、链接。正文里的外链会自动加上 `rel="sponsored nofollow noopener"` 并在新窗口打开。建议按这个结构写：

```md
## 领取步骤
1. 点上面的按钮打开平台……
2. 注册时填码……

## 适用条件
- 谁能领、在哪能用、能否叠加、有效期。

## 使用感受
你自己的真实体验：值不值、适合谁、有什么坑。

## 注意事项
- 常见的失效情况和坑。
```

只有标题、图标、一句介绍和链接的页面，搜索引擎会当成没有价值的推广页，很难排上去。写得越具体、越是你自己的经验，越容易被找到。

`src/content/offers/` 里的 `example-invite.md`、`example-coupon.md` 是两条草稿示例（不对应真实平台），演示邀请码和已过期的优惠券页面。有了自己的内容后可以删掉，对应的图标在 `src/assets/icons/demo-a.svg`、`demo-b.svg`。

## 改站名、邮箱、域名

都在 `site.config.mjs`：

| 字段 | 默认值 | 用在 |
| --- | --- | --- |
| `name` | `le.aoe.top` | 页头、网页标题末尾、结构化数据 |
| `tagline` | `优惠码 · 优惠券 · 邀请链接` | 页头副标题、首页标题 |
| `description` | 一句站点介绍 | 首页的搜索结果描述 |
| `domain` | `le.aoe.top` | canonical、sitemap、robots.txt |
| `email` | `xm@aoe.top` | 页脚「广告合作」、首页结构化数据 |
| `ownerName` | `le.aoe.top 站长` | 首页结构化数据（Person） |
| `verification` | 都是空 | Google、Bing、百度的站点验证码，填了才输出对应的 `<meta>` |

改了 `domain`，还要同步改 `public/CNAME`（`yarn verify` 会检查两者一致），并在本仓库的 Pages 设置（Settings → Pages）里改自定义域名。默认分享图 `src/assets/og-default.png` 上印着站名，改站名后可以换一张 1200×630 的图。

## 提交到搜索引擎

先攒几条真实内容（建议至少 3 条），再去提交，免得搜索引擎第一次来只看到空站：

1. [Google Search Console](https://search.google.com/search-console)：添加网址前缀 `https://le.aoe.top/`，用「HTML 标记」验证，把验证码填到 `site.config.mjs` 的 `verification.google`，发布后点验证；然后在「站点地图」提交 `sitemap.xml`。
2. [Bing Webmaster Tools](https://www.bing.com/webmasters)：可以直接从 Google Search Console 导入；或用 meta 验证，填 `verification.bing`，再提交 sitemap。
3. [百度搜索资源平台](https://ziyuan.baidu.com/)：添加站点，用「HTML 标签」验证，填 `verification.baidu`，再提交 sitemap。百度可能抓不到 GitHub Pages 上的站，提交后用「抓取诊断」看一下能不能抓到。

## 发布

- **自动**：`main` 有新提交时，`.github/workflows/deploy.yml` 构建（含草稿和不含草稿各一次）并检查，然后用 `GITHUB_TOKEN` 把 `dist/` 作为一个普通提交推到本仓库的 `gh-pages` 分支，Pages 从它的根目录发布。用 `GITHUB_TOKEN` 推的提交不会自动触发 Pages 构建，所以推完后 workflow 会请求一次构建，并等它按 `gh-pages` 的头建好，约 5 分钟内没建好 run 就失败。本仓库还没开 Pages 时只给一条 warning。只有发布这个 job 有写权限，它不装依赖。PR 上只构建和检查，不发布；在别的分支上手动运行也不发布。在 `main` 上手动运行 `Build and deploy` 可以重新发布一次。
- **手动**：在本机跑 `yarn deploy`。它只发布 `origin/main` 的最新提交：工作区要干净，当前 HEAD 要等于 `origin/main`，否则直接退出。它会构建、检查，再用本机 git 的 HTTPS 凭据推到本仓库的 `gh-pages`，Pages 会自动重新构建。内容没变就不提交。
- 不强推，每次发布都留一个提交。`gh-pages` 还不存在时，第一次发布会建一个不带源码历史的新分支。`gh-pages` 只放构建产物，不要手改，也不要往里合并 `main`。
- `public/CNAME` 和 `public/.nojekyll` 会原样进 `dist/`。CNAME 保住自定义域名，`.nojekyll` 让 Pages 不跑 Jekyll（否则 `_astro/` 目录会被丢掉）。

## 目录

```
site.config.mjs              站名、邮箱、域名、验证码
src/content.config.ts        内容字段定义（schema）
src/content/offers/*.md      每条推广
src/assets/icons/            平台图标
src/lib/offers.ts            取条目（过滤草稿）、生成标题和关键词
src/pages/                   首页、详情页、404、sitemap.xml、robots.txt
templates/offer.md           新条目模板
scripts/check-dist.mjs       构建后检查（yarn verify）
scripts/deploy-pages.sh      发布脚本（yarn deploy）
```
