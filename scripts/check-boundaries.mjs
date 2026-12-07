import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, dirname } from 'node:path';
import ts from 'typescript';

const root = resolve('src');
const adapters = new Set(['app', 'ui', 'render', 'maps', 'i18n']);
const imports = new Map();
for (const name of await readdir(root, { recursive: true })) {
  if (!name.endsWith('.ts')) continue;
  const path = join(root, name);
  const domain = name.split(/[\\/]/)[0];
  const file = ts.createSourceFile(
    name,
    await readFile(path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const dependencies = [];
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
    if (!statement.moduleSpecifier || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const target = statement.moduleSpecifier.text;
    if (!target.startsWith('.')) continue;
    const resolved = resolve(dirname(path), target);
    const targetDomain = relative(root, resolved).split(/[\\/]/)[0];
    if (!adapters.has(domain) && adapters.has(targetDomain))
      throw new Error(`${name} importuje adapter ${target}`);
    if (
      ts.isImportDeclaration(statement) ? statement.importClause?.isTypeOnly : statement.isTypeOnly
    )
      continue;
    dependencies.push(resolved);
  }
  imports.set(path, dependencies);
}
const visited = new Set();
const open = new Set();
function check(path) {
  if (open.has(path))
    throw new Error(
      'Cykl importów runtime: ' + [...open, path].map((p) => relative(root, p)).join(' → '),
    );
  if (visited.has(path)) return;
  open.add(path);
  for (const next of imports.get(path) ?? []) check(next);
  open.delete(path);
  visited.add(path);
}
for (const path of imports.keys()) check(path);
console.log('Granice modułów i importy runtime OK');
