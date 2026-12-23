// Offline FlashCreate / CHIEF review. Loops describe journeys, never authorization.
import { readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = fileURLToPath(new URL("../apps/web/src/", import.meta.url));
const graph = JSON.parse(readFileSync(new URL("./participation.json", import.meta.url)));
const css = readFileSync(join(root,"styles/participation.css"), "utf8");
assert(css.includes("prefers-reduced-motion: no-preference"));
assert(!/infinite|alternate|bounce/i.test(css));
for (const [role, duration] of Object.entries(graph.timing)) {
  assert(duration >= 180 && duration <= 320);
  assert(css.includes('[data-pm="'+role+'"]'));
  assert(css.includes('--pm-time: '+duration+'ms'));
}
for (const [name, loop] of Object.entries(graph.loops)) {
  assert(loop.length >= 3 && loop[0] === loop.at(-1), name);
  for (const node of loop) assert(graph.surfaces[node], node);
}
const observed = new Set();
for (const path of readdirSync(root, {recursive:true})) {
  if (!path.endsWith(".tsx") || path.endsWith(".test.tsx")) continue;
  const source = readFileSync(join(root,path),"utf8");
  const tokens = [...source.matchAll(/data-pm=(?:\{[^}]*?\?\s*)?"(\w+)"/g)].map(m=>m[1]);
  if (!tokens.length) continue;
  const name = basename(path,".tsx");
  const rules = graph.surfaces[name];
  assert(rules, "Unregistered motion in "+path);
  assert.deepEqual(new Set(tokens),new Set(Object.keys(rules)),name);
  assert(Object.keys(rules).length <= 2,name);
  for (const [token, reason] of Object.entries(rules)) {
    assert(graph.timing[token] && reason.trim());
    console.log(name, token, graph.timing[token]+"ms", reason);
  }
  observed.add(name);
}
assert.deepEqual(observed,new Set(Object.keys(graph.surfaces)));
