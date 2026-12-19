---
title: 把你的博客接入 Git 社
date: 2026-12-18
author: club
tag: RSS
pinned: false
summary: 写过的文章留在自己的博客就好。官网读取标题、日期和摘要，读者点开文章就会回到你的原站。
---
## 找到订阅地址

在自己的博客上找 RSS 或 Atom 链接。打开后，应该能看到最近几篇文章的标题，以及 `rss` 或 `feed` 标签。复制地址栏里的链接。

## 添加个人资料

打开 [成员配置文件](https://github.com/HY-gc/hy-gc.github.io/blob/main/data/members.json)。如果已经有自己的资料，补上 `rss` 字段就够了。第一次加入时，可以参照下面的例子添加一个对象。

```json
{
  "id": "example",
  "name": "你的昵称",
  "avatar": "/avatars/example.webp",
  "blog": "https://example.org/",
  "rss": "https://example.org/feed.xml"
}
```

## 检查同步结果

在仓库根目录运行下面两条命令，打开本地预览，试试用自己的头像筛选文章。

```bash
npm run sync
npm run dev
```

确认标题和链接都对了，就可以提交 PR。合并后，网站每小时会尝试同步一次。以后只管在自己的博客更新就好。
