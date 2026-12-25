#!/usr/bin/env bash
# 构建并发布到 GitHub Pages。平时由 .github/workflows/deploy.yml 在 main 更新后自动运行；
# 本机也能跑：yarn deploy（用本机 git 的 HTTPS 凭据推送）。
#
# 构建产物推到本仓库 aoe-top/le.aoe.top 的 gh-pages 分支，Pages 从它的根目录发布。
# 每次发布是一个普通提交，不强推，发布历史都留着；内容没变就不提交。
# 分支还不存在时，建一个没有父提交的新分支（孤儿分支），不带源码历史。
#
# 只发布 main：CI 由 workflow 的条件保证；本机要求工作区干净，且 HEAD 就是 origin 上最新的 main。
# 本机推送会正常触发 Pages 构建；CI 用 GITHUB_TOKEN 推送不会，由 workflow 另外请求构建。
#
# 环境变量：
#   PAGES_REPO    推送地址，默认本仓库（测试时可换成本机的假仓库）
#   PAGES_BRANCH  发布分支，默认 gh-pages
#   SKIP_BUILD=1  CI 里前面已经构建过时跳过构建（仍会再检查一遍 dist）
set -euo pipefail

REPO="${PAGES_REPO:-https://github.com/aoe-top/le.aoe.top.git}"
BRANCH="${PAGES_BRANCH:-gh-pages}"

cd "$(dirname "$0")/.."

if [ "${GITHUB_ACTIONS:-}" != true ]; then
  if [ -n "$(git status --porcelain)" ]; then
    echo "✗ 工作区有没提交的改动或新文件，先提交或收起再发布：" >&2
    git status --short >&2
    exit 1
  fi
  git fetch -q origin main
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse FETCH_HEAD)" ]; then
    echo "✗ 只能发布 origin/main 的最新提交：现在 HEAD 是 $(git rev-parse --short HEAD)，origin/main 是 $(git rev-parse --short FETCH_HEAD)。" >&2
    echo "  先合并到 main，再 git switch main && git pull 后重跑。" >&2
    exit 1
  fi
fi

src="$(git rev-parse --short HEAD)"
# CI 里没有 git 身份，用 Actions 机器人的
name="$(git config user.name || echo 'github-actions[bot]')"
email="$(git config user.email || echo '41898282+github-actions[bot]@users.noreply.github.com')"

if [ "${SKIP_BUILD:-}" != 1 ]; then
  yarn build
fi
# 正式构建检查（同 yarn verify）：CNAME、.nojekyll、_astro 都在，草稿没有混进来。
# 直接用 node 跑，CI 的发布 job 不需要 yarn
node scripts/check-dist.mjs

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# ls-remote 返回 2 表示分支不存在；别的非 0（网络、权限）直接失败
if git ls-remote --exit-code --heads "$REPO" "refs/heads/$BRANCH" >/dev/null; then
  git clone -q --depth 1 --branch "$BRANCH" "$REPO" "$work"
else
  rc=$?
  [ "$rc" -eq 2 ] || exit "$rc"
  echo "· ${BRANCH} 还不存在，新建孤儿分支"
  git init -q "$work"
  git -C "$work" symbolic-ref HEAD "refs/heads/$BRANCH"
  git -C "$work" remote add origin "$REPO"
fi
# 换成这次的构建结果：旧文件全删掉，只留 .git
find "$work" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$work/"

cd "$work"
git add -A
if git diff --cached --quiet; then
  echo "✓ 内容没有变化，不需要发布"
  exit 0
fi
git -c user.name="$name" -c user.email="$email" \
  commit -q -m "deploy: $(date '+%Y-%m-%d %H:%M %Z') from aoe-top/le.aoe.top@$src"
git push -q origin "HEAD:refs/heads/$BRANCH"
echo "✓ 已推送到 ${REPO} 的 ${BRANCH}，Pages 一两分钟后更新：https://$(cat CNAME)/"
