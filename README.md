# Tavern of Zombies

Polskojęzyczna przeglądarkowa gra strategiczna inspirowana gatunkiem symulatorów epidemii. Własny kod i oprawa. Wersja 0.1.0 — grywalny fundament.

## Uruchomienie

Node.js 22: `npm start`, następnie http://localhost:4173. Bez instalacji zależności. `npm test` uruchamia testy. Statyczne pliki można też hostować na dowolnym serwerze HTTP.

## Rozgrywka

Wybierz fikcyjną mapę demonstracyjną lub wyszukaj pełną nazwę polskiej miejscowości (w tym village, hamlet, isolated_dwelling i locality w OSM). Wybierz wynik i rozmiar planszy. Rozmieść schrony, posterunki, barykady, bramy i rozpocznij epidemię. Użyj pauzy i zmiany tempa. Przeciąganie przesuwa planszę; kółko przybliża.

## Architektura

- src/engine.js: deterministyczny generator, raster mapy, BFS flow fields, indeks przestrzenny, cywile, infekcje, obrona, wynik.
- src/maps.js: zapytania Overpass ograniczone do obiektów w Polsce, dokładne nazwy, cache 24h, ograniczenie liczby zapytań i obsługa błędów.
- src/main.js: sterowanie, HUD i Canvas, odseparowane od symulacji.
- test/engine.test.js: testy rdzenia, CI.

Dane © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright. Brak kopiowania danych gry oryginalnej. Publiczny Overpass jest usługą best effort, bez gwarancji; nie używać do masowego indeksowania. Produkcja powinna korzystać z własnego ekstraktu Polski, indeksu PRNG/SIMC i lokalnego cache. W tej wersji dokładna nazwa musi istnieć w OSM; nie ma gwarancji kompletności wszystkich wsi. Obiekty OSM ograniczane do obszaru Polski, ale prostokąt planszy przy granicy nie jest przycinany do dokładnego wielokąta państwa. Import obejmuje ways, bez pełnych multipoligonów. Mosty i złożone warstwy nie są jeszcze dokładnie modelowane. Populacja jest fikcyjna. Bramy są przechodnimi znacznikami, bez otwierania/zamykania; schrony mają nieograniczoną pojemność. Brak kampanii, multiplayera i zaawansowanych jednostek. Nie ma gwarancji wydajności dla 5000 jednostek bez benchmarku.