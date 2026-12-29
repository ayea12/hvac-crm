// Searching and splitting long lists into pages. The search words and page
// number live in the web address, so a filtered list can be bookmarked.

export function param(value: string | string[] | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

export function matches(search: string, ...texts: (string | null | undefined)[]) {
  return !search || texts.join(" ").toLowerCase().includes(search.toLowerCase());
}

export function paginate<T>(all: T[], page: string | string[] | undefined, size = 10) {
  const pages = Math.max(1, Math.ceil(all.length / size));
  const current = Math.min(pages, Math.max(1, Math.floor(Number(page)) || 1));
  const start = (current - 1) * size;
  return { rows: all.slice(start, start + size), page: current, pages, total: all.length, first: all.length ? start + 1 : 0 };
}

export function withParams(path: string, params: Record<string, string | number | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && !(key === "page" && value === 1)) query.set(key, String(value));
  }
  return query.size ? `${path}?${query}` : path;
}
