import { existsSync } from "node:fs";
if (!existsSync("org-profile/profile/README.md")) process.exit(0);
import fs from "node:fs";
import MarkdownIt from "markdown-it";
const root = "org-profile/profile/";
const content = fs
  .readFileSync(root + "README.md", "utf8")
  .replace(
    "https://raw.githubusercontent.com/HY-gc/.github/main/profile/banner.svg",
    "banner.svg",
  )
  .replaceAll("https://hy-gc.github.io/", "/");
fs.mkdirSync("dist/organization", { recursive: true });
fs.copyFileSync(root + "banner.svg", "dist/organization/banner.svg");
fs.writeFileSync(
  "dist/organization/index.html",
  '<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HY-gc · 组织 README 本地预览</title><style>body{background:#0d1117;color:#e6edf3;font:16px/1.65 system-ui;max-width:900px;margin:auto;padding:28px 5%}img{width:100%}a{color:#58a6ff;text-decoration:none}h2{border-bottom:1px solid #333;padding-bottom:6px}table{border-collapse:collapse}td,th{border:1px solid #30363d;padding:6px 12px}blockquote{border-left:4px solid #333;margin:24px 0;padding-left:16px;color:#9ba5b1}</style>' +
    new MarkdownIt({ html: true }).render(content) +
    "</html>",
);
