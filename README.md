# HY-gc · 合肥一中 Git 社

Astro 静态站点，目标地址为 https://hy-gc.github.io/ 。使用 Node.js 24 和 npm。

## 本地开发

```sh
npm ci
npm run sync
npm run dev
```

同步命令可选。没有联网时，站点使用上次同步的本地缓存或随仓库提供的项目快照。全站搜索依赖构建后生成的 Pagefind 索引，完整预览请运行以下命令。

```sh
npm test
npm run check
npm run build
npm run preview
```

编辑 src/pages 下的页面。首页的 Git 图标和光效在 src/pages/index.astro，共用样式在 src/styles/site.css。站内文章在 src/posts/，Markdown 文件名 同时决定文章网址和评论归属，发布后尽量保持不变。

## 让个人博客加入聚合

在 data/members.json 的数组里追加一个对象。下面是示例，正式配置只收录同意公开的资料。

```json
{
  "id": "example",
  "name": "昵称",
  "avatar": "/avatars/example.webp",
  "blog": "https://example.org/",
  "rss": "https://example.org/feed.xml",
  "bio": "个人简介",
  "github": "example",
  "siteLabel": "个人主页",
  "accent": "#65baff",
  "interests": ["摄影", "前端开发"],
  "works": [
    {"name": "作品名称", "description": "一句话介绍", "url": "https://example.org/project"}
  ],
  "links": [{"label": "相册", "url": "https://example.org/photos"}]
}
```

头像可放在 public/avatars，也可填公开图片网址。id 使用小写英文字母、数字和连字符，保持唯一，club 为保留值。只有 id、name、avatar 和 blog 必填，blog 可填写个人网站。accent 使用六位十六进制颜色。没有订阅文章时主页会隐藏文章区，博客筛选只展示有文章的作者。提交前运行 npm run sync 和 npm run build，检查 /members/example/、/blog/ 和 /feed.xml。

同步脚本读取公开 RSS 或 Atom，每个源保留最新 60 篇有日期、标题和网页地址的文章，按链接去重。标题指向原文。单源失败时沿用同一地址上次成功的缓存。缓存被清理后需重新同步。项目列表来自组织最近推送的 100 个公开仓库，排除 fork。

## GitHub Pages 与评论

取得权限后先检查远端默认分支和已有提交，合并历史后再推送。仓库为 HY-gc/hy-gc.github.io。将 Pages 的发布来源设为 GitHub Actions。工作流在 main 推送、手动运行及每小时第 17 分钟触发，发布 dist 目录。定时任务实际运行时间可能延迟。

在公开仓库启用 Discussions，安装 Giscus 应用并授予该仓库权限。在 https://giscus.app/zh-CN 选择仓库与讨论分类，将生成的 repo、repoId、category、categoryId 填入 data/giscus.json。只使用公开标识，不需要令牌。未配置时隐藏评论组件。站内文章按 pathname 匹配讨论，外部文章保留原站评论。

本站由学生独立维护，与学校及教育集团无隶属或合作关系。

## 社团动态

动态与关于页共用 /about/，旧地址 /changelog/ 会跳至 /about/#log。在 data/history.json 最前面添加最新记录，填写日期 date、类型 type、标题 title 和站内地址 url。没有对应页面时将 url 留为空字符串。第一条自动标记为 HEAD。

## 写作、活动与投票

复制 src/posts/rss.md 为新的小写英文文件名。文章头部包含 title、date（YYYY-MM-DD）、summary、tag、author（成员 id 或 club）、pinned（布尔值）和可选 cover（public 下以 / 开头的图片路径）。默认使用生成的分享图。二、三级标题自动进入目录。行内公式使用单个美元符号包裹，块级公式使用双美元符号。站内文章进入搜索、统一订阅和作者主页。远端文章只展现摘要，有全文才估算阅读时间。

/activity/ 汇合当前收录文章和公开非 fork 仓库的默认分支提交、PR、版本发布。统计按北京时间计算，热力图覆盖最近 364 天。GitHub 请求失败时沿用对应仓库的缓存。

/vote/ 在本机且 data/poll.json 的 issue 为 null 时提供不保存结果的交互预览。正式启用时，在 HY-gc/hy-gc.github.io 仓库建立公开 Issue，首帖约定 👍 表示 Tab、❤️ 表示 Space。将 issue 填为该 Issue 的数字编号，执行 npm run sync 后构建。每个非机器人账号只计最新的有效反应，取消两种反应即撤票。公开站点只读取反应，不获取登录凭证。若 GitHub API 限流，页面保留上次同步的票数。

## 组织首页预览

在本地 org-profile 目录放置 HY-gc/.github 的独立检出。运行 npm run build 和 npm run preview 后可访问 /organization/。预览将官网链接指向本地，实际组织资料仍使用正式网址。该目录不参与 Pages 构建。
