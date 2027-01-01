---
name: write-phongtn-post
description: >-
  Author, structure, and format blog posts for phongtn.com (Astro v5) following
  the site's editorial style, Vietnamese/English typography conventions,
  theme-aware Mermaid diagrams (replacing ASCII text diagrams), Markdown tables,
  Shiki code blocks, and build verification checklist. Use whenever creating a
  new post, rewriting/polishing an existing post, or converting drafts/notes
  into a published post in src/content/post/.
---

# Write Blog Post for `phongtn.com`

Use this skill whenever authoring or refactoring a blog post in `src/content/post/` for `phongtn.com`.

## 1. Language & Voice Principles

- **Preserve the author's chosen language:** Write in Vietnamese if the user prompts in Vietnamese, or in English if the user prompts in English. **Never auto-translate** English posts/UI into Vietnamese or vice versa unless explicitly requested.
- **Voice:** Solution Architect with a product-oriented mindset (and ultra runner). Write clearly, practically, and directly — favor concrete mental models, trade-offs, real-world analogies, and scannable summaries over filler prose.
- **Unicode:** Always save Vietnamese text in standard **NFC** precomposed UTF-8 (no NFD combining marks).

## 2. File Location & Frontmatter Schema

Create posts at `src/content/post/<kebab-case-slug>.md` (or `<slug>/index.md` when bundling local images).

Every post MUST satisfy `src/content.config.ts`:

```yaml
---
title: "Concise Title Under 60 Characters"
description: "1–2 clear sentences summarizing what the reader will learn."
publishDate: "YYYY-MM-DD"
# updatedDate: "YYYY-MM-DD"   # optional
# lang: "en"                  # optional: set "en" for English-only posts
tags: ["ai", "rag"]           # 2–4 concise lowercase tags
# draft: false                # set true for work-in-progress
---
```

### Frontmatter Rules
- **`title`**: Strictly **≤ 60 characters** (enforced by Zod schema), no trailing whitespace, no leading emoji.
- **`description`**: Concise, scannable 1–2 sentences (shown on `/posts/` cards and SEO/OG meta).
- **`tags`**: 2–4 lowercase tags. Reuse existing tags when relevant (`ai`, `rag`, `agent`, `vectordb`, `python`, `economic`, `fed`, `architecture`, `running`, `web performance`) so the `/posts/` topic filter stays cohesive.
- **No duplicate H1 in body**: `Masthead.astro` renders `title` as the sole `<h1>` on the page. Start the Markdown body directly with a short intro paragraph, then use `##` for major sections and `###` for subsections.

## 3. Editorial Structure & Vertical Rhythm

Structure deep-dive posts for a `66ch` reading column and sticky Table of Contents (`TOC.astro`):

1. **Opening Lead (1–2 short paragraphs):** State the problem, why it matters, and what the post covers.
2. **Numbered `##` Sections (`## 1. ...`, `## 2. ...`):** Keep headings concise so they scan cleanly in the right-hand TOC and mobile `<details>` TOC.
3. **Short, Scannable Paragraphs:** Aim for 2–4 lines per paragraph; break dense explanations with bullet lists, comparison tables, or Mermaid diagrams.
4. **Blank Line Before `---`:** Always leave an empty line before any horizontal rule `---` (a `---` immediately below text or an image is parsed as a Setext `<h2>` and creates a broken TOC entry).
5. **Summary / Key Takeaways & References:** End long technical or economics posts with a concise takeaway section or glossary table and source links if applicable.

## 4. Diagrams: Always Use Mermaid (Never ASCII / Text Art)

`phongtn.com` runs `src/plugins/remark-mermaid.ts` + a dynamic Light/Dark theme-aware Mermaid renderer in `BlogPost.astro` styled with `Be Vietnam Pro`.

- **Never** draw box-and-arrow diagrams with ASCII characters (`+---+`, `┌───┐`, `|`, `v`, `==>`).
- **Always** use fenced ```` ```mermaid ```` blocks.
- **Supported diagram types:** `flowchart TD`, `flowchart LR`, `sequenceDiagram`, `stateDiagram-v2`, `erDiagram`.
- **Quoting rule:** Always wrap node labels containing Vietnamese diacritics, parentheses, colons, slashes, or punctuation in double quotes:
  ```mermaid
  flowchart TD
      Q["User Query"] --> R{"Intent Router (LLM)"}
      R -->|"Structured filter"| SQL["SQL Database"]
      R -->|"Semantic search"| VEC["Vector DB (pgvector)"]
      SQL --> OUT["LLM Final Response"]
      VEC --> OUT
  ```
- **Clarity & Mobile Readability:**
  - Keep each diagram focused (**5–10 nodes**). If an architecture has many variants (e.g., 7 RAG patterns), split it into 2 clear diagrams rather than one giant cramped graph.
  - Prefer `flowchart TD` for tall step-by-step pipelines and `flowchart LR` for compact 3–5 stage flows or folder trees.

## 5. Tables, Code Blocks, Blockquotes & Admonitions

- **Comparison Tables:** Use standard GFM Markdown tables (2–4 columns, concise cell text). `src/plugins/rehype-table-wrapper.ts` automatically wraps tables in a horizontally scrollable `.table-wrapper` for mobile.
- **Code Blocks:** Always specify a language identifier (`python`, `ts`, `sql`, `bash`, `json`, etc.) and optional `title="path/to/file.py"` for Shiki (`rehype-pretty-code`). Support `// [!code ++]` / `// [!code --]` diff annotations when showing before/after code.
- **Blockquotes (`>`):** Use for crisp analogies, mental models, or memorable takeaways (renders with a left accent border in native `Be Vietnam Pro Italic`).
- **Admonitions:** Use custom remark directives sparingly for high-value callouts:
  ```markdown
  :::tip
  Practical recommendation or shortcut.
  :::
  ```
  Supported types: `:::note`, `:::tip`, `:::important`, `:::warning`, `:::caution`.
- **Images:** Prefer local images placed next to the post (or in `src/assets/`) with descriptive `alt` text so Astro optimizes them with explicit dimensions (zero CLS).

## 6. Verification Checklist Before Publishing

After creating or updating a post, always verify:

1. **Type-check & Build:**
   ```bash
   ASTRO_TELEMETRY_DISABLED=1 XDG_CONFIG_HOME=/tmp npm run check
   ASTRO_TELEMETRY_DISABLED=1 XDG_CONFIG_HOME=/tmp npm run build
   ```
2. **Confirm OG Image:** Verify `dist/og-image/<slug>.png` was generated cleanly (100% Vietnamese diacritics rendered via `Be Vietnam Pro`).
3. **Confirm Mermaid Blocks:** If the post contains Mermaid diagrams, verify `dist/posts/<slug>/index.html` contains the expected `<div class="mermaid-diagram"` blocks and preview in Light & Dark Mode (`npm run preview`) to confirm zero syntax errors and zero mobile horizontal overflow.
