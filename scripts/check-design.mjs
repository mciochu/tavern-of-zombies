import { readFileSync, existsSync } from 'node:fs';
const root = 'docs/design/';
const rows = JSON.parse(readFileSync(root + 'backlog.json', 'utf8'));
const ids = new Set(rows.map((r) => r.id));
if (ids.size !== rows.length) throw Error('Duplikaty ID');
for (const r of rows) {
  if (
    !/^[A-Z]+-\d{2}$/.test(r.id) ||
    !['D', 'P', 'M'].includes(r.status) ||
    !r.accept ||
    !r.title ||
    !existsSync(r.path)
  )
    throw Error('Nieprawidłowy wpis ' + r.id);
  for (const d of r.deps) if (!ids.has(d)) throw Error('Brak zależności ' + d);
}
for (const name of [
  'README.md',
  'FIRST-SLICE.md',
  'BACKLOG.md',
  'MASTER-GAME-DESIGN.md',
  'INTERACTIONS.md',
  'ROADMAP.md',
  'REFERENCE.md',
]) {
  const content = readFileSync(root + name, 'utf8');
  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g))
    if (!match[1].startsWith('https:') && !existsSync(root + match[1]))
      throw Error('Brak linku ' + match[1]);
}
const graph = new Map(rows.map((r) => [r.id, r.deps]));
const visiting = new Set(),
  visited = new Set();
function visit(id) {
  if (visiting.has(id)) throw Error('Cykl zależności ' + id);
  if (visited.has(id)) return;
  visiting.add(id);
  for (const d of graph.get(id)) visit(d);
  visiting.delete(id);
  visited.add(id);
}
for (const id of ids) visit(id);
const backlog = readFileSync(root + 'BACKLOG.md', 'utf8');
for (const id of ids)
  if (!backlog.includes('| ' + id + ' |')) throw Error('Brak ID w tabeli ' + id);
console.log('Design: ' + rows.length + ' unikalnych ID; zależności, ścieżki i linki lokalne OK');
