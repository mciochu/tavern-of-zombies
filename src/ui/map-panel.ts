import { byId, element } from './dom.ts';
import { pl, errorMessage } from '../i18n/pl.ts';
import { pass } from '../world/grid.ts';
import type { MapProvider, Place, World } from '../world/types.ts';
export function bindMapPanel(provider: MapProvider, apply: (g: World) => void, isDemo: () => void) {
  let places: Place[] = [],
    busy = false;
  const search = element('search', 'form'),
    select = element('places', 'select'),
    load = element('load', 'button'),
    demo = element('demo', 'button'),
    status = byId('status');
  const submit = search.querySelector('button');
  if (!submit) throw Error('Brak przycisku wyszukiwania');
  const setBusy = (v: boolean) => {
    busy = v;
    submit.disabled = v;
    load.disabled = v || !places.length;
    demo.disabled = v;
  };
  demo.onclick = () => {
    if (!busy) isDemo();
  };
  search.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    places = [];
    select.replaceChildren();
    select.disabled = true;
    setBusy(true);
    status.textContent = pl.searching;
    try {
      places = await provider.search(element('name', 'input').value);
      for (const [i, p] of places.entries()) {
        const o = document.createElement('option');
        o.value = String(i);
        o.textContent =
          p.name + ' · ' + p.detail + ' · ' + p.lat.toFixed(4) + ', ' + p.lon.toFixed(4);
        select.append(o);
      }
      select.disabled = !places.length;
      status.textContent = places.length ? pl.found : pl.notFound;
    } catch (e) {
      status.textContent = errorMessage(e);
    } finally {
      setBusy(false);
    }
  };
  load.onclick = async () => {
    if (busy || !places.length) return;
    setBusy(true);
    status.textContent = pl.loading;
    try {
      const next = await provider.load(
        places[Number(select.value)],
        Number(element('size', 'select').value),
        (done, total) => {
          if (total > 1)
            status.textContent =
              done === total
                ? 'Przetwarzanie geometrii całej mapy…'
                : 'Pobieranie terenu · część ' + (done + 1) + ' z ' + total + '…';
        },
      );
      if (!next.geography && !next.cells.some((_, i) => pass(next, i)))
        throw Error(pl.invalidTerrain);
      apply(next);
      status.textContent =
        'Mapa OSM: ' + next.features.length.toLocaleString('pl-PL') + ' obiektów.';
    } catch (e) {
      status.textContent = pl.mapError + errorMessage(e);
    } finally {
      setBusy(false);
    }
  };
}
