// One key per recorded API answer: "METHOD /path?sorted-query". Empty query
// values are dropped, the same way src/app/core/api.service.ts drops them.
export function key(method, path, params = {}) {
  const query = Object.entries(params)
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => [k, String(v)])
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return `${method} /${path.replace(/^\//, '')}${query ? `?${query}` : ''}`;
}
