export function element<K extends keyof HTMLElementTagNameMap>(
  id: string,
  tag: K,
): HTMLElementTagNameMap[K] {
  const el = document.getElementById(id);
  if (!el || el.tagName.toLowerCase() !== tag) throw Error('Brak elementu UI: ' + id);
  return el as HTMLElementTagNameMap[K];
}
export function byId(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw Error('Brak elementu UI: ' + id);
  return el;
}
