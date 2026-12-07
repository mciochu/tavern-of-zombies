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
