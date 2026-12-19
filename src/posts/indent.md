---
title: 按一下 Tab，文件里写了什么？
author: club
date: 2026-12-19
tag: 编辑器
summary: 同样按一下 Tab，为什么有人提交了一个字符，有人却提交了四个？
pinned: true
---
## 先看文件

在编辑器里敲一下 Tab，光标向右跳了四格。你能确定刚才写进去的是四个空格吗？

打开浏览器控制台，试试这段 JavaScript。两行代码看起来可能差不多，打印出来的数字却不一样。

```js
const tab = "\treturn 1"
const spaces = "    return 1"

for (const line of [tab, spaces]) {
  console.log(line.charCodeAt(0), line.length)
}
// 9  9
// 32 12
```

第一行开头是一个制表符，字符编码为 9。第二行开头是四个空格，每个编码为 32。编辑器可以把一次按键转换成多个空格，所以单看按键分不出阵营。

## 为什么有时只跳一格

想象每隔四列立一个路标。制表符会把光标送到下一个路标。如果从第 0 列出发，要走四格。如果从第 3 列出发，只用走一格。

对于等宽、单列字符组成的文本，假设当前列从 0 开始计数，列号为 $c$，制表位间距为 $w$，这次移动的格数就是

$$
d = w - (c \bmod w)
$$

## 合作时听谁的

接手别人的仓库，先找找有没有 `.editorconfig`。比如下面这段约定 JavaScript 文件用两个空格缩进，Makefile 的命令行用制表符。

```ini
[*.js]
indent_style = space
indent_size = 2

[Makefile]
indent_style = tab
```

至于新开的项目，决定权在你。[给 Tab 或 Space 投一票 →](/vote/)
