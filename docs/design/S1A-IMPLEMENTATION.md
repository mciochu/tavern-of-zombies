# S1A — integralność planu, identyfikatory i polecenia

Baza: 782c34cbf28d96841967fc7e4efccde6310ce649. 8 grudnia 2026. Wersja poprawkowa 0.5.1. Zakres: AUD-F01, AUD-F02, część AUD-F08/F12; CORE-07/10, ZONE-11, UI-08.

## Reguły i decyzje

- Usunięcie ostatniego segmentu strefy w planowaniu usuwa jej rejestr. Uszkodzenie obwodu w epidemii zachowuje naruszoną strefę i nie zwraca kosztu. Polecenie removeZone usuwa całą planowaną strefę atomowo, weryfikuje właściciela segmentów i zwraca koszt. Na razie dostępne w GameSession, bez nowego przycisku.
- Każda konstrukcja posiada dodatnie DefenseId, przydzielane po walidacji. Osobne liczniki nextDefenseId i nextZoneId są zapisywane, nie cofają się przy usunięciu. Polecenia removeDefense i toggleGateId adresują istniejący obiekt jednoznacznie; wcześniejsze komendy współrzędnościowe zachowano dla odczytu i powtórek. UI wskazuje obiekt, a do sesji wysyła ID. Przesuwanie i edycja obwodu nadal nie są zaimplementowane.
- Snapshot v1: nowe opcjonalne pola w formacie dyskowym; odczyt dawnych zapisów bez obu liczników przypisuje ID według kolejności tablicy, usuwa puste strefy tylko z planu. Nie rekonstruuje historycznych usuniętych ID. Zapis wejściowy nie jest modyfikowany. Nowe zapisy wymagają poprawnych ID i liczników. Odrzucamy dokładne duplikaty pozycji i błędne referencje do stref, nadmiar segmentów/bram; nie zakazujemy wszystkich zachodzących na siebie kół legalnego obwodu. Pełna walidacja kolizji pozostaje do wykonania.
- CommandResult zawiera ok, actualCost (ujemny przy zwrocie), affectedIds lub reason i opcjonalny detail. Stare dispatch zachowuje wynik boolean. Podgląd zwykłych konstrukcji i commit używają placementError; UI wyświetla przyczynę błędu. Dotychczasowy raster nadal może przesunąć osobę przy budowie ściany, zgodnie ze starymi testami; CORE-05 nie jest zamknięte.
- Nie zmieniano grafiki, modelu populacji, mechaniki infekcji, czasów ani nawigacji. Nie deklarujemy identycznych sum kontrolnych pomiędzy starymi i nowymi wersjami reguł.

## Dowody

test/audit-s1.test.js: pierwsze dwa testy nie przechodziły przed poprawką (strefa=1 po usunięciu wszystkich segmentów; brak wyjątku dla duplikatu). Dodatkowe testy obejmują migrację, brak ponownego użycia ID, powtórkę, zniszczenie w epidemii, odrzucone komendy, koszt, błędne referencje i duplikat niezależnie od ID. AUD-T001/002/003/009/010 mają bezpośredni dowód w tych testach.

## Dalsze zadania S1

CORE-10/UI-05: przesuwanie z zachowaniem ID. ZONE-11: pełna edycja geometrii. CORE-05/06: wspólne reguły i czas. AUD-F05: kolejność klasyfikacji zagrożenia po ruchu/infekcji. AUD-F06/07: hierarchiczne przejścia i wydajność. UI-02/03/06/07: kategorie faz, cofanie/ponawianie, reset planu. Następnie S2: trwała populacja. Nie oznaczać całego S1 jako ukończonego.

## Weryfikacja wydania

63/63 testy jednostkowe i integracyjne, w tym 12 nowych. Pełne npm run verify: formatowanie, granice modułów, TypeScript, testy, build i Playwright (1440×900, 390×844, import 10 km z fixture) przeszło. Walidator dokumentacji: 203 wymagania i 178 prób.

Krótki benchmark Janik, 20 kroków (średnia bez pierwszego), porównanie historyczne:

| Populacja | Tryb       | 0.5.0 (ms) | 0.5.1 (ms) |
| --------: | ---------- | ---------: | ---------: |
|       650 | Bez strefy |      12,55 |      13,10 |
|       650 | Otwarta    |      20,21 |      21,39 |
|       650 | Zamknięta  |      10,37 |      11,72 |
|      5000 | Bez strefy |      74,05 |      77,76 |
|      5000 | Otwarta    |     116,27 |     109,22 |
|      5000 | Zamknięta  |      69,48 |      70,31 |

To krótkie pomiary z różnych uruchomień, nie dowód braku regresji p95/p99 ani długotrwałej wydajności. Wyniki pozostają blisko poprzednich, nawigacja otwartej strefy nadal wymaga optymalizacji.
