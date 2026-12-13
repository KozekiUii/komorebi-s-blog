type SearchMatch = { url: string; meta: { title: string }; content: string };

interface PagefindResult {
  data: () => Promise<SearchMatch>;
}

interface PagefindApi {
  init: () => Promise<void>;
  search: (term: string) => Promise<{ results: PagefindResult[] }>;
}

const input = document.querySelector<HTMLInputElement>("#search-input");
const status = document.querySelector<HTMLElement>("#search-status");
const results = document.querySelector<HTMLElement>("#search-results");
const form = input?.form;
let pagefind: Promise<PagefindApi> | undefined;
let generation = 0;
let timer: number | undefined;

function loadSearch(): Promise<PagefindApi> {
  if (!pagefind) {
    const modulePath = "/pagefind/pagefind.js";
    pagefind = (async () => {
      const api = (await import(/* @vite-ignore */ modulePath)) as PagefindApi;
      await api.init();
      return api;
    })().catch((error) => {
      pagefind = undefined;
      throw error;
    });
  }
  return pagefind;
}

async function search(term: string, current: number): Promise<void> {
  if (!status || !results || current !== generation) return;
  if (term.length < 2) return;
  status.textContent = "正在搜索…";
  try {
    const api = await loadSearch();
    const { results: found } = await api.search(term);
    const matches = await Promise.all(found.slice(0, 20).map((result) => result.data()));
    if (current !== generation) return;
    status.textContent = matches.length
      ? found.length > matches.length ? `找到 ${found.length} 篇文章，显示前 ${matches.length} 篇。` : `找到 ${matches.length} 篇文章。`
      : "没有找到匹配文章，试试更短或更具体的关键词。";
    for (const match of matches) results.append(createResult(match));
  } catch {
    if (current === generation) status.textContent = "搜索索引暂时无法加载，可以先从文章归档浏览。";
  }
}

function createResult(match: SearchMatch): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = match.url;
  const title = document.createElement("strong");
  title.textContent = match.meta.title;
  const excerpt = document.createElement("span");
  excerpt.textContent = match.content.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
  link.append(title, excerpt);
  return link;
}

function schedule(value: string, delay = 0): void {
  if (!status || !results) return;
  const term = value.trim();
  const current = ++generation;
  window.clearTimeout(timer);
  results.replaceChildren();
  if (term.length < 2) {
    status.textContent = "输入至少两个字符开始搜索。";
    return;
  }
  timer = window.setTimeout(() => void search(term, current), delay);
}

input?.addEventListener("input", () => schedule(input.value, 120));
form?.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!input) return;
  const next = new URL(location.href);
  if (input.value.trim()) next.searchParams.set("q", input.value.trim());
  else next.searchParams.delete("q");
  history.replaceState(history.state, "", next);
  schedule(input.value);
});

const initial = new URLSearchParams(location.search).get("q");
if (input && initial) {
  input.value = initial;
  schedule(initial);
}

export {};