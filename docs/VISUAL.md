# Warstwa wizualna

Domyślny widok operacyjny renderuje lokalną geometrię OSM, bez zapytań o kafle. Widok kartograficzny jest opcjonalny; klasyfikacja budynków nadal jest widoczna w inspektorze. Cienie są wyłącznie wizualne, nie zmieniają kolizji. Kropki tłumu zachowują współrzędne i interpolację. Zasięgi domyślnie kontekstowe, można włączyć wszystkie. Efekty odczytują zdarzenia ostrzału i nie wpływają na symulację ani snapshot. HUD 100dvh z panelem operacji. Canvas 2D pozostaje podstawą; nie deklarujemy pełnej zgodności graficznej z oryginałem ani wydajności bez pomiarów.

## Weryfikacja

Chromium headless na VPS, 1366 × 768, mapa Janik, 5 próbek co 500 ms po rozruchu epidemii, debug aktywny; w obu wersjach zablokowano zewnętrzne kafle. Wyniki orientacyjne, nie test GPU użytkownika.

| Populacja | FPS przed | FPS po | Canvas przed | Canvas po |
| --------- | --------: | -----: | -----------: | --------: |
| 650       |        60 |     60 |      2,06 ms |   0,96 ms |
| 5000      |      18,8 |   37,6 |     21,06 ms |   2,96 ms |

Uruchomienie pomiaru: node benchmarks/render.mjs (opcjonalnie SMOKE_URL wskazuje poprzednią wersję). Zweryfikowano rozmiary 1920 × 1080, 1366 × 768, 1280 × 720, 390 × 844 i 844 × 390 bez przewijania całej strony i błędów JS. Test 10 km używa kontrolowanego fixture, nie publicznego API.

## Dalsze etapy

Pełne wielokątowe strefy bezpieczeństwa, pojazdy i rozbudowana fizyka fortyfikacji wymagają osobnych mechanik. Obecny schron jest punktem ewakuacji, nie zabezpieczonym poligonem. Bramy nadal nie mają pełnej logiki otwierania. Efekty obejmują ostrzał i infekcję na mapie wektorowej. Panel operacji zastępuje stały formularz; osobny ekran menu, minimapa, heatmapa, dodatkowe ustawienia jakości i WebGL nie zostały jeszcze wdrożone. Nie kopiujemy zasobów gry referencyjnej.

## 0.4.0 — druga faza oprawy

- Tekstury lasów, pól, trawy i wody są dekoracyjne, powtarzalne, przycięte do geometrii i nie mają kolizji.
- Detale dachów pozostają estymacją artystyczną; nie reprezentują danych o rzeczywistym dachu.
- Minimapa używa tej samej geometrii i współrzędnych. Kliknięcie centruje kamerę, strzałki przesuwają, Enter/Home dopasowuje widok. Pozycje jednostek są odświeżane z częstotliwością około 4 Hz.
- Opcjonalna warstwa zagęszczenia pokazuje liczbę zombie w 64 × 64 sektorach, w skali logarytmicznej. Nie jest modelem prawdopodobieństwa infekcji.
- Menu główne wstrzymuje symulację podczas otwarcia; ustawienia i wczytywanie używają istniejących paneli. Ustawienia grafiki migrują z 0.3 i nie są elementem snapshotu.
- Efekty ewakuacji, infekcji, ostrzału i zniszczenia są powiązane z rzeczywistymi zdarzeniami symulacji. Pula ograniczona do 400 efektów.
- Schron pokazuje rzeczywisty promień wejścia 2,4 m na mapach wektorowych. To nie jest pełna wielokątowa strefa bezpieczeństwa. Uszkodzone barykady mają pasek zdrowia.

### Pomiary 0.4

Ten sam benchmark Chromium headless, Janik, 1366 × 768, pięć próbek. Domyślne nowe tekstury i minimapa aktywne, warstwa zagęszczenia wyłączona.

| Populacja |  FPS | TPS | Canvas + minimapa |
| --------- | ---: | --: | ----------------: |
| 650       |   60 |   8 |           0,80 ms |
| 5000      | 42,4 |   8 |           2,16 ms |

Pomiary krótkie, orientacyjne. Nie stanowią gwarancji wydajności dla innych urządzeń lub map. Sprawdzono ponownie pięć rozdzielczości bez przewijania całej strony. Wciąż brakuje wielokątowych stref bezpieczeństwa, otwieranych bram, pełnych modeli pojazdów i niezależnego backendu WebGL. Canvas pozostaje rendererem produkcyjnym.
