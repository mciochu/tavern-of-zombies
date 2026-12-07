import type { DefenseKind, Phase, Outcome } from '../simulation/types.ts';
export const pl = {
  defense: {
    wall: 'Barykada',
    gate: 'Brama',
    guard: 'Posterunek',
    heavy: 'Ciężki posterunek',
    safe: 'Schron',
  } satisfies Record<DefenseKind, string>,
  phase: { plan: 'PRZYGOTOWANIE', run: 'EPIDEMIA', end: 'ZAKOŃCZONO' } satisfies Record<
    Phase,
    string
  >,
  outcome: {
    contained: 'Epidemia opanowana',
    timeout: 'Koniec operacji',
    lost: 'Miasto utracone',
  } satisfies Record<Outcome, string>,
  pause: 'Pauza',
  resume: 'Wznów',
  demo: 'Fikcyjna mapa demonstracyjna.',
  placed: 'Zmieniono rozmieszczenie.',
  invalidPlacement: 'Nie można zmienić tego pola (teren, budżet lub faza gry).',
  searching: 'Wyszukiwanie w Polsce…',
  found: 'Wybierz właściwą miejscowość i obszar.',
  notFound: 'Brak wyniku. Sprawdź pełną nazwę i polskie znaki.',
  loading: 'Pobieranie obiektów i generowanie planszy…',
  invalidTerrain: 'Brak przechodniego terenu.',
  mapError: 'Nie zmieniono mapy: ',
  invalidName: 'Podaj pełną nazwę miejscowości.',
  invalidArea: 'Nieprawidłowy obszar.',
  emptyMap: 'Nie znaleziono obiektów mapy. Zwiększ obszar lub wybierz inną miejscowość.',
  incompleteMap: 'Serwer map nie ukończył zapytania. Zmniejsz obszar.',
  invalidData: 'Serwer zwrócił nieprawidłowe dane.',
};
export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
