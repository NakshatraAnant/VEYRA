import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";

/** Render admin-authored Markdown to sanitised HTML (XSS-safe). */
export function renderMarkdown(md: string) {
  const html = marked.parse(md || "", { async: false, gfm: true }) as string;
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
}
