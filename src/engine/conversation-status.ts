import type { WorldDefinition, Dialogue } from '../worlds/schema';
import type { WorldProgress } from './progression';
import { meets } from '../worlds/narrative.ts';
const versions = new WeakMap<Dialogue, Map<string, string>>();
export function conversationKey(w: WorldDefinition, p: WorldProgress, id: string) {
  const d = w.dialogues[id];
  if (!d) return '';
  const start = d.entries?.find((e) => meets(p.flags, e))?.node ?? d.start;
  let cache = versions.get(d);
  if (!cache) {
    cache = new Map();
    versions.set(d, cache);
  }
  let version = cache.get(start);
  if (!version) {
    const visited = new Set<string>(),
      queue = [start],
      texts: string[] = [];
    while (queue.length) {
      const n = queue.shift()!;
      if (visited.has(n) || !d.nodes[n]) continue;
      visited.add(n);
      const node = d.nodes[n];
      texts.push(JSON.stringify(node));
      queue.push(...node.choices.flatMap((c) => (c.next ? [c.next] : [])));
    }
    let h = 2166136261;
    for (const char of texts.join('')) h = Math.imul(h ^ char.charCodeAt(0), 16777619);
    version = start + ':' + (h >>> 0).toString(36);
    cache.set(start, version);
  }
  return version;
}
export function pendingConversation(w: WorldDefinition, p: WorldProgress, id: string) {
  if (!w.dialogues[id]) return false;
  if (p.cursors[id]) return true;
  const entry = w.dialogues[id].entries?.find((e) => meets(p.flags, e));
  if (id === w.intro && p.introComplete && (!entry || entry.node === w.dialogues[id].start))
    return false;
  return !p.dialogueRead?.[id]?.includes(conversationKey(w, p, id));
}
export function finishConversation(p: WorldProgress, id: string, key: string) {
  const read = ((p.dialogueRead ??= {})[id] ??= []);
  if (!read.includes(key)) read.push(key);
  (p.dialogueRead ??= {})[id] = read.slice(-100);
  if (p.dialogueStarts) delete p.dialogueStarts[id];
}
