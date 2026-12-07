# Fortyfikacje i strefy bezpieczeństwa — 0.5.0

## Sterowanie

- W fazie przygotowania wybierz **Linia barykad**, kliknij dwa końce i zatwierdź Zbuduj.
- Wybierz **Strefa bezpieczeństwa**, kliknij 3–12 wierzchołków prostego wielokąta. Pierwszy bok zawiera automatyczną bramę. Panel pokazuje koszt i błędy. Zatwierdzenie jest atomowe — nie pobiera pieniędzy, jeśli choć jeden segment nie przejdzie walidacji.
- Przed epidemią lub w jej trakcie wybierz **Steruj bramą** i kliknij bramę. Nie można zamknąć bramy na cywilu ani zombie.
- Otwarta strefa przyciąga cywilów, którzy mogą oczekiwać wewnątrz. Zamknij bramę, gdy są w środku i nie ma tam zombie. Zabezpieczona strefa ewakuuje znajdujących się w niej cywilów.
- Przerwany obwód lub zombie wewnątrz wyłączają ewakuację strefy. Kolory i etykiety są wyprowadzane z rzeczywistego stanu.
- Istniejące pojedyncze schrony poza strefami działają jak wcześniej.

## Architektura

Polecenia fortify i toggleGate są walidowane i zapisywane w historii GameSession. Snapshot v1 ma nowe opcjonalne pola zones, open oraz zoneId; stare zapisy bez tych pól są obsługiwane. Brama bez pola open jest traktowana jak otwarta. Powtórki nowej wersji sprawdzono sumą kontrolną. Nie gwarantujemy identycznych sum kontrolnych historycznych powtórek między różnymi wersjami silnika.

Obwód tworzą rzeczywiste kołowe segmenty kolizji o promieniu 2,4 m, z rozstawem maksymalnie 4,5 m. Są niszczalne i odświeżają nawigację. Zamknięta brama jest przeszkodą tego samego rodzaju. Indeks przestrzenny przeszkód dynamicznych ogranicza liczbę testów kolizji. Otwarta brama ma osobne punkty podejścia po obu stronach. Grafika obwodu, stan bramy i pasek HP nie zmieniają mechaniki.

## Ograniczenia

Wielokątowe strefy i linie są dostępne na mapach wektorowych. Pojedyncze bramy działają również na mapie demonstracyjnej. Budowa dozwolona tylko w przygotowaniu; bramy można obsługiwać podczas epidemii. Maks. 8 stref, 12 wierzchołków i 160 segmentów na operację budowania. Strefa min. 100 m², bok min. 12 m. Aktualnie jedna brama na strefę, bez systemu pojemności, napraw i ponownego użycia uszkodzonego obwodu. Zniszczenie segmentu dezaktywuje strefę. Na dużych mapach ograniczona rozdzielczość nawigacji nadal może wpływać na dojście do bramy; ostatni odcinek jest ciągły. Nie wprowadzano WebGL ani nowej mechaniki pojazdów.

## Weryfikacja

51 testów jednostkowych/integracyjnych, w tym 7 nowych dotyczących fortyfikacji. Playwright sprawdza realny interfejs strefy i bramy na mapie Janika, a także poprzednie testy map, zapisów i widoku mobilnego.

Benchmark: `node benchmarks/fortifications.mjs`, VPS, Janik, 20 kroków z czego średnia poniżej pomija pierwszy krok, 28 segmentów w obwodzie. Czas na krok wynosi 125 ms.

| Populacja | Bez strefy | Strefa otwarta | Strefa zamknięta |
| --------- | ---------: | -------------: | ---------------: |
| 650       |   12,55 ms |       20,21 ms |         10,37 ms |
| 5000      |   74,05 ms |      116,27 ms |         69,48 ms |

Pierwszy krok z budową nawigacji: 155–253 ms w tym krótkim pomiarze. Otwarte strefy zwiększają koszt pola nawigacyjnego; 5000 jednostek jest blisko limitu kroku. Wyniki orientacyjne, nie test długiej epidemii, 10 km ani GPU użytkownika.
