/**
 * 新闻正文的轻量块解析。
 *
 * 为什么需要（2026-10-22 加）：
 * data/news.json 里的 content 一直是纯文本，详情页只按空行切段落。证书类、
 * 展会回顾类新闻经常要放小标题和数据表，纯段落会挤成一坨、可读性差。
 *
 * 这里只支持五种最小语法，够用且不会把编辑端搞复杂：
 *   ## 小标题        → heading(2)
 *   ### 小标题       → heading(3)
 *   - 条目（每行）    → list
 *   | 单元格 | 单元格 | → table（第一行为表头，| --- | 分隔行自动跳过）
 *   ![图注](/路径.webp|1200x900) → image（尺寸可省略）
 *   其余              → paragraph
 *
 * 兼容性：老文章的内容里没有这些符号，全部落到 paragraph 分支，渲染结果与
 * 改造前一致。
 */

export type NewsBlock =
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "list"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "image"; src: string; alt: string; width: number; height: number }
  | { type: "paragraph"; text: string };

/** 正文插图：![图注](/images/xxx.webp|896x916) */
const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)|]+?)(?:\|(\d+)x(\d+))?\)$/;

/** Markdown 表格的分隔行：| --- | :---: | */
const TABLE_SEPARATOR = /^\|?[\s:|-]+\|?$/;

function splitRow(line: string): string[] {
  return line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function parseNewsBlocks(content: string): NewsBlock[] {
  const chunks = content
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const blocks: NewsBlock[] = [];

  for (const chunk of chunks) {
    const lines = chunk
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    if (lines[0].startsWith("|")) {
      const rows = lines
        .filter((line) => !TABLE_SEPARATOR.test(line))
        .map(splitRow);
      if (rows.length > 0) {
        blocks.push({ type: "table", head: rows[0], rows: rows.slice(1) });
        continue;
      }
    }

    if (lines.every((line) => line.startsWith("- "))) {
      blocks.push({
        type: "list",
        items: lines.map((line) => line.slice(2).trim()).filter(Boolean),
      });
      continue;
    }

    /*
     * 正文插图（2026-11-30 补）。
     *
     * 此前 `IMAGE_LINE` 与 `NewsBlock` 的 image 分支、详情页的 figure 渲染
     * 三处都已就位，唯独这里没有接：`![图注](...)` 会一直落到 paragraph，
     * 页面上原样打印一行 Markdown。企业新闻要配现场图，顺手补上。
     *
     * 宽高必须给真值（Next/Image 靠它算比例、避免布局抖动）；省略时
     * 回落 3:2，宁可比例有偏差也不留 0 值让 next/image 报错。
     */
    const imageMatch = IMAGE_LINE.exec(lines[0]);
    if (imageMatch) {
      blocks.push({
        type: "image",
        alt: imageMatch[1].trim(),
        src: imageMatch[2].trim(),
        width: imageMatch[3] ? Number(imageMatch[3]) : 1200,
        height: imageMatch[4] ? Number(imageMatch[4]) : 800,
      });
      continue;
    }

    if (lines[0].startsWith("### ")) {
      blocks.push({ type: "heading", level: 3, text: lines[0].slice(4).trim() });
      continue;
    }

    if (lines[0].startsWith("## ")) {
      blocks.push({ type: "heading", level: 2, text: lines[0].slice(3).trim() });
      continue;
    }

    blocks.push({ type: "paragraph", text: lines.join(" ") });
  }

  return blocks;
}

function blockText(block: NewsBlock): string {
  switch (block.type) {
    case "heading":
      return block.text;
    case "list":
      return block.items.join(" ");
    case "table":
      return [block.head.join(" "), ...block.rows.map((row) => row.join(" "))].join(" ");
    case "image":
      return "";
    default:
      return block.text;
  }
}

/** 去掉语法符号后的纯文本，用于 <meta description>、JSON-LD 与列表摘要。 */
export function plainNewsText(content: string): string {
  return parseNewsBlocks(content)
    .map(blockText)
    .join(" ")
    .replace(/\*\*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 列表卡片摘要：取第一个块，超长截断。 */
export function newsExcerpt(content: string, max = 140): string {
  const first = parseNewsBlocks(content)[0];
  const text = (first ? blockText(first) : "").replace(/\*\*/g, "");
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trim()}…`;
}
