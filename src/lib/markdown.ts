import MarkdownIt from "markdown-it";
import katex from "@vscode/markdown-it-katex";
import { createHighlighter } from "shiki";
const languages = [
  "bash",
  "json",
  "js",
  "ts",
  "html",
  "css",
  "python",
  "yaml",
  "markdown",
  "cpp",
  "rust",
  "ini",
];
const theme = "github-dark";
const highlighter = await createHighlighter({
  themes: [theme],
  langs: languages,
});
export function renderMarkdown(body: string) {
  const md = new MarkdownIt({
    html: false,
    highlight: (code, language) => {
      const lang = highlighter.getLoadedLanguages().includes(language)
        ? language
        : "text";
      return highlighter.codeToHtml(code, { lang, theme });
    },
  });
  const plugin =
    typeof katex === "function"
      ? katex
      : (katex as { default: typeof katex }).default;
  md.use(plugin, {
    enableBareBlocks: false,
    enableMathBlockInHtml: false,
    throwOnError: false,
    trust: false,
  });
  const tokens = md.parse(body, {});
  const headings: { id: string; title: string }[] = [];
  tokens.forEach((token, i) => {
    if (token.type === "heading_open" && ["h2", "h3"].includes(token.tag)) {
      const inline = tokens[i + 1];
      const title = (inline.children ?? [])
        .map((child) =>
          child.type.startsWith("math_inline")
            ? child.content
            : md.renderer.renderInlineAsText([child], md.options, {}),
        )
        .join("")
        .trim();
      if (!title) return;
      const id = "section-" + (headings.length + 1);
      token.attrSet("id", id);
      headings.push({ id, title });
    }
  });
  return { html: md.renderer.render(tokens, md.options, {}), headings };
}
