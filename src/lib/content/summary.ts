// The original notes keep their full Markdown. Only show complete, readable
// summaries in the reading header; some imported descriptions start mid-tag.
export function readableSummary(description: string): string {
  if (/<[a-z!/]|\](?:\[|\()|\[\[|!?\[[^\]]*$|^整理时间|^原创\s|充电站 ;\)|:\/\/|data-type|^- - /i.test(description)) return "";
  const text = description.replace(/^(?:[-*#>]+\s*)+/, "")
    .replace(/[*_\x60]{2}/g, "").replace(/\s+/g, " ").trim();
  if (text.length < 10 || text.length > 96 || /[：:，,]$/.test(text)) return "";
  return text;
}
