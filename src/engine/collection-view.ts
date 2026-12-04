import type { InventoryCommand } from '../worlds/schema';
import type { ItemState } from '../worlds/inventory-operations';
import { collectedItems } from '../worlds/inventory';
import { escape } from './content-player';
import { grantKnowledge, scrollSections } from '../worlds/knowledge';
import type { WorldDefinition } from '../worlds/schema';
interface Progress {
  inventoryState?: Record<string, ItemState>;
  introComplete?: boolean;
  flags?: string[];
  memories?: string[];
  concepts?: string[];
  planet?: { collected: string[] };
}
export function collectionView(
  worlds: WorldDefinition[],
  kind: string,
  ports: {
    inventoryOptions?: (
      item: string
    ) => { command: InventoryCommand; label: string; allowed: boolean; reason: string }[];
    useInventory?: (item: string, command: InventoryCommand) => void;
    progress: (w: WorldDefinition) => Progress;
    met: (w: WorldDefinition) => boolean;
    show: (s: string) => void;
    close: () => void;
  }
) {
  const shell = (title: string, content: string) => {
    ports.show(
      `<h2>${escape(title)}</h2><div class="row"><button data-collection-tab="philosophers">Filósofos</button><button data-collection-tab="memories">Pergaminos</button><button data-collection-tab="concepts">Conceptos</button><button data-collection-tab="inventory">Inventario</button></div>${content}<button id="collection-close">Cerrar colección</button>`
    );
    document
      .querySelectorAll<HTMLButtonElement>('[data-collection-tab]')
      .forEach((b) => (b.onclick = () => render(b.dataset.collectionTab!)));
    document.getElementById('collection-close')!.onclick = ports.close;
  };
  const render = (tab: string) => {
    if (tab === 'inventory') {
      const seen = new Set<string>();
      const items = worlds
        .flatMap((w) =>
          collectedItems(
            w,
            ports.progress(w).planet?.collected ?? [],
            ports.progress(w).inventoryState
          ).map((item) => ({ ...item, world: w.title }))
        )
        .filter((item) => !item.itemId || (!seen.has(item.itemId) && !!seen.add(item.itemId)));
      shell(
        'Inventario · Objetos recogidos',
        items.length
          ? `<p>${items.length} objetos conservados en esta partida. Pulsa uno para conocer su significado.</p><div class="inventory-grid">${items.map((o, i) => `<button class="inventory-item" data-inventory="${i}">${o.image ? `<img src="${escape(o.image)}" alt="">` : ''}<b>${escape(o.name)}</b><small>${escape(o.world)} · ${escape(o.scene)}</small></button>`).join('')}</div>`
          : '<p>Aún no has recogido objetos en esta partida. Los conceptos y los pergaminos de conocimiento tienen sus propias secciones.</p>'
      );
      document.querySelectorAll<HTMLButtonElement>('[data-inventory]').forEach(
        (b) =>
          (b.onclick = () => {
            const o = items[Number(b.dataset.inventory)];
            shell(
              o.name,
              `${o.image ? `<img class="inventory-detail" src="${escape(o.image)}" alt="">` : ''}<p><b>Recogido en:</b> ${escape(o.world)} · ${escape(o.scene)}</p><p>${escape(o.category ?? 'Objeto recogido')} · ${o.state?.given ? 'Entregado' : o.state?.consumed ? 'Consumido' : o.state?.equipped ? 'Equipado' : 'En el inventario'}</p>${o.functionality ? `<p><b>Función:</b> ${escape(o.functionality)}</p>` : ''}<h3>Qué significa</h3>${o.description
                .split('\n')
                .filter(Boolean)
                .map((t) => `<p>${escape(t)}</p>`)
                .join(
                  ''
                )}${o.itemId ? `<div class="row">${(ports.inventoryOptions?.(o.itemId) ?? []).map((c) => `<button data-item-command="${c.command}" ${c.allowed ? '' : 'disabled'} title="${escape(c.reason)}">${escape(c.label)}</button>`).join('')}</div>${(ports.inventoryOptions?.(o.itemId) ?? []).some((c) => !c.allowed) ? `<small>${escape((ports.inventoryOptions?.(o.itemId) ?? []).find((c) => !c.allowed)!.reason)}</small>` : ''}` : ''}<button id="inventory-back">Volver al inventario</button>`
            );
            document.getElementById('inventory-back')!.onclick = () => render('inventory');
            document
              .querySelectorAll<HTMLButtonElement>('[data-item-command]')
              .forEach(
                (b) =>
                  (b.onclick = () =>
                    ports.useInventory?.(o.itemId!, b.dataset.itemCommand as InventoryCommand))
              );
          })
      );
      return;
    }
    if (tab === 'philosophers') {
      const authors = worlds.filter((w) => w.role !== 'home');
      shell(
        'Colección de filósofos',
        `<div class="philosopher-album">${authors.map((w) => (ports.met(w) ? `<button data-author="${w.id}"><img src="${escape(w.philosopher.portrait)}" alt="${escape(w.philosopher.name)}"><b>${escape(w.philosopher.name)}</b></button>` : '<div class="unknown-author" aria-label="Filósofo por conocer"><span>?</span><small>Por conocer</small></div>')).join('')}</div>`
      );
      document.querySelectorAll<HTMLButtonElement>('[data-author]').forEach(
        (b) =>
          (b.onclick = () => {
            const w = authors.find((w) => w.id === b.dataset.author)!,
              p = w.authorProfile;
            shell(
              w.philosopher.name,
              `<img class="portrait" src="${escape(w.philosopher.portrait)}" alt="${escape(w.philosopher.name)}">${p ? `<h3>Vida y biografía</h3><p>${escape(p.life)}</p><h3>Obras</h3><ul>${p.works.map((t) => `<li>${escape(t)}</li>`).join('')}</ul><h3>Pensamiento</h3><p>${escape(p.thought)}</p>` : `<p>${escape(w.summary)}</p><p>La biografía y las obras de esta ficha están pendientes de ampliar.</p>`}`
            );
          })
      );
      return;
    }
    const entries = worlds.flatMap((w) => {
      const p = ports.progress(w),
        flags = p.flags ?? [],
        memories = [...(p.memories ?? [])];
      grantKnowledge(w, { flags, memories });
      const ids = tab === 'concepts' ? (p.concepts ?? []) : memories,
        table = tab === 'concepts' ? w.concepts : w.memories;
      return ids.filter((id) => table[id]).map((id) => ({ w, id, entry: table[id], flags }));
    });
    shell(
      tab === 'concepts' ? 'Conceptos descubiertos' : 'Pergaminos de conocimiento',
      entries.length
        ? entries
            .map(
              ({ w, id, entry, flags }, i) =>
                `<button class="knowledge-card" data-knowledge="${i}"><b>${escape(entry.name)}</b><small>${escape(w.philosopher.name)}${w.knowledgeScrolls?.some((s) => s.id === id) ? ' · ' + scrollSections(w, flags, id).length + '/' + w.knowledgeScrolls.find((s) => s.id === id)!.sections.length + ' apartados descubiertos' : ''}</small></button>`
            )
            .join('')
        : '<p>Todavía no has obtenido pergaminos en esta partida. Completa misiones para registrar lo aprendido.</p>'
    );
    document.querySelectorAll<HTMLButtonElement>('[data-knowledge]').forEach(
      (b) =>
        (b.onclick = () => {
          const { w, id, entry, flags } = entries[Number(b.dataset.knowledge)],
            sections = scrollSections(w, flags, id);
          shell(
            entry.name,
            sections.length
              ? sections
                  .map(
                    (s) => `<section><h3>${escape(s.title)}</h3><p>${escape(s.text)}</p></section>`
                  )
                  .join('')
              : `<p>${escape(entry.text)}</p>`
          );
        })
    );
  };
  render(kind === 'worlds' ? 'philosophers' : kind);
}
