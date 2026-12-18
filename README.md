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

编辑 src/pages 下的页面。首页的 Git 图标和光效在 src/pages/index.astro，共用样式在 src/styles/site.css。站内文章在 data/notes.json，slug 同时决定文章网址和评论归属，发布后尽量保持不变。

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
