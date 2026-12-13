type Card = [url: string, title: string, description: string];
type PagefindResult = {
  id: string;
  data: () => Promise<{
    url: string;
    meta: { title: string; description?: string };
    plain_excerpt?: string;
    content: string;
  }>;
};
interface SearchEngine {
  init: () => Promise<void>;
  destroy: () => Promise<void>;
  preload: (term: string) => Promise<void>;
  search: (term: string) => Promise<{ results: PagefindResult[] }>;
}

const input = document.querySelector<HTMLInputElement>("#search-input");
const status = document.querySelector<HTMLElement>("#search-status");
const results = document.querySelector<HTMLElement>("#search-results");
const hint = document.querySelector<HTMLLinkElement>("link[data-search-cards]");
const limit = 20;
let engine: Promise<SearchEngine> | undefined;
let cards: Record<string, Card> = {};
let generation = 0;
let retries = 0;
let timer: number | undefined;
let composing = false;
let activeTerm = "";

// Do not block search on the optional catalog. A slow or stale CDN response,
// local development or a new Pagefind format can always use result.data().
if (hint) {
  void fetch(hint.href)
    .then(async (response) => {
      if (response.ok) cards = (await response.json()) ?? {};
    })
    .catch(() => {});
}

async function createEngine(): Promise<SearchEngine> {
  // Browsers cache rejected module imports too. Only change the URL after
  // failure; a normal visit reuses the preloaded script.
  const path = "/pagefind/pagefind.js" + (retries ? "?retry=" + retries : "");
  const api = await import(/* @vite-ignore */ path);
  const instance: SearchEngine = api.createInstance({ metaCacheTag: hint?.dataset.searchCards });
  await instance.init();
  return instance;
}

function loadSearch() {
  return engine ??= createEngine().catch((error) => {
    retries++;
    engine = undefined;
    throw error;
  });
}

function resetSearch() {
  // A rejected fragment fetch is cached inside the Pagefind instance.
  void engine?.then((api) => api.destroy()).catch(() => {});
  engine = undefined;
  activeTerm = "";
}

async function getCard(result: PagefindResult): Promise<Card> {
  const cached = cards[result.id];
  if (Array.isArray(cached) && cached.length === 3 &&
      cached.every((part) => typeof part === "string") && /^\/posts\/[^/?#]+\/$/.test(cached[0])) {
    return cached;
  }
  const match = await result.data();
  const text = match.meta.description || match.plain_excerpt || match.content;
  return [match.url, match.meta.title, text.replace(/\u200b/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140)];
}

function createResult([url, title, description]: Card): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = url;
  const heading = document.createElement("strong");
  heading.textContent = title;
  const excerpt = document.createElement("span");
  excerpt.textContent = description;
  link.append(heading, excerpt);
  return link;
}

async function search(term: string, current: number) {
  if (!status || !results || current !== generation) return;
  timer = undefined;
  try {
    const api = await loadSearch();
    if (current !== generation) return;
    const { results: found } = await api.search(term);
    if (current !== generation) return;
    const top = found.slice(0, limit);
    // Bounded batches preserve Pagefind order even when individual fragments
    // load out of order. Stop scheduling requests if the user keeps typing.
    let shown = 0;
    for (let i = 0; i < top.length; i += 5) {
      const batch = await Promise.allSettled(top.slice(i, i + 5).map(getCard));
      if (current !== generation) return;
      for (const item of batch) {
        if (item.status !== "fulfilled") continue;
        results.append(createResult(item.value));
        shown++;
      }
    }
    if (shown < top.length) {
      resetSearch();
      status.textContent = `找到 ${found.length} 篇文章，部分结果未能加载。请按回车重试。`;
    } else if (!shown) {
      status.textContent = "没有找到匹配文章，试试更短或更具体的关键词。";
    } else {
      status.textContent = found.length > shown
        ? `找到 ${found.length} 篇文章，显示前 ${shown} 篇。`
        : `找到 ${shown} 篇文章。`;
    }
  } catch {
    if (current !== generation) return;
    resetSearch();
    status.textContent = "搜索索引暂时无法加载。请按回车重试，或从文章归档浏览。";
  } finally {
    if (current === generation) results.setAttribute("aria-busy", "false");
  }
}

function schedule(value: string, immediate = false) {
  if (!status || !results) return;
  const term = value.trim();
  if (term && term === activeTerm) {
    if (immediate && timer !== undefined) {
      window.clearTimeout(timer);
      void search(term, generation);
    }
    return;
  }
  const current = ++generation;
  window.clearTimeout(timer);
  timer = undefined;
  activeTerm = term;
  results.replaceChildren();
  results.setAttribute("aria-busy", String(term.length >= 2));
  if (term.length < 2) {
    status.textContent = "输入至少两个字符开始搜索。";
    return;
  }
  status.textContent = "正在搜索…";
  if (immediate) {
    void search(term, current);
    return;
  }
  // Start loading the relevant index chunks during the short input debounce.
  void loadSearch().then((api) => {
    if (current === generation && timer !== undefined) return api.preload(term);
  }).catch(() => {});
  timer = window.setTimeout(() => void search(term, current), 45);
}

if (input) {
  // This script and its resource hints are included only on /search/.
  void loadSearch().catch(() => {});
  input.addEventListener("compositionstart", () => {
    composing = true;
    schedule("");
  });
  input.addEventListener("compositionend", () => {
    composing = false;
    schedule(input.value);
  });
  input.addEventListener("input", (event) => {
    if (!composing && !(event as InputEvent).isComposing) schedule(input.value);
  });
  input.form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (composing) return;
    const next = new URL(location.href);
    const term = input.value.trim();
    if (term) next.searchParams.set("q", term);
    else next.searchParams.delete("q");
    history.replaceState(history.state, "", next);
    schedule(term, true);
  });
  const initial = new URLSearchParams(location.search).get("q");
  if (initial) {
    input.value = initial;
    schedule(initial, true);
  }
}

export {};
