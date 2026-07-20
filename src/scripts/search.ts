interface PagefindResult {
  data: () => Promise<{ url: string; meta: { title: string }; content: string }>;
}

interface PagefindApi {
  init: () => Promise<void>;
  search: (term: string) => Promise<{ results: PagefindResult[] }>;
}

const input = document.querySelector<HTMLInputElement>("#search-input");
const status = document.querySelector<HTMLElement>("#search-status");
const results = document.querySelector<HTMLElement>("#search-results");
let pagefind: PagefindApi | undefined;

async function loadSearch(): Promise<PagefindApi> {
  if (pagefind) return pagefind;
  const modulePath = "/pagefind/pagefind.js";
  pagefind = (await import(/* @vite-ignore */ modulePath)) as PagefindApi;
  await pagefind.init();
  return pagefind;
}

async function search(term: string): Promise<void> {
  if (!status || !results) return;
  results.replaceChildren();
  if (term.trim().length < 2) {
    status.textContent = "输入至少两个字符开始搜索。";
    return;
  }

  status.textContent = "正在搜索...";
  try {
    const api = await loadSearch();
    const response = await api.search(term.trim());
    const matches = await Promise.all(response.results.slice(0, 20).map((result) => result.data()));
    status.textContent = matches.length ? `找到 ${matches.length} 篇文章。` : "没有找到匹配文章。";
    for (const match of matches) results.append(createResult(match));
  } catch {
    status.textContent = "搜索索引暂时无法加载，请稍后重试。";
  }
}

function createResult(match: { url: string; meta: { title: string }; content: string }): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = match.url;
  const title = document.createElement("strong");
  title.textContent = match.meta.title;
  const excerpt = document.createElement("span");
  excerpt.textContent = match.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
  link.append(title, excerpt);
  return link;
}

input?.addEventListener("input", () => void search(input.value));

export {};
