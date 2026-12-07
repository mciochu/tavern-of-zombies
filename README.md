# Tavern of Zombies

Polskojęzyczny RTS o fikcyjnej epidemii na mapach Polski. Własny kod i oprawa. Wersja 0.2.0 — modularny fundament.

## Uruchomienie

Node.js 24 LTS, npm. `npm ci`, `npm run dev` (build + serwer) i http://localhost:4173. Po zmianie kodu ponów build. `npm run verify` sprawdza typy, testy i build. `npm start` serwuje gotowy dist/ (PORT/HOST konfigurowalne).

## Architektura

- core: zegar i deterministyczny RNG; world: geometria, teren i import OSM.
- maps: kontrakt MapProvider i adapter Overpass; navigation: flow fields.
- simulation: kontrakty, stan i kolejność aktualizacji; entities: indeks przestrzenny.
- infection, civilians, combat, defense: niezależne systemy symulacji.
- scenario: reguły i parametry; render: Canvas i kamera; ui: HUD, wejście i panel map.
- i18n: polskie słowniki dynamicznego interfejsu; app: kompozycja modułów.
- test: testy Node, fixtures bez sieci. scripts: powtarzalny build esbuild.

Zobacz [ARCHITECTURE.md](docs/ARCHITECTURE.md) i [DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Rozgrywka

Wyszukaj pełną nazwę polskiej miejscowości (także wieś, przysiółek, osada w OSM), wybierz wynik i rozmiar planszy. Rozmieść schrony, posterunki, barykady i bramy, rozpocznij epidemię. Dostępne są pauza, tempo i fikcyjna mapa offline.

Dane © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright. Publiczny Overpass jest usługą best effort, bez gwarancji; docelowo własny ekstrakt Polski, indeks PRNG/SIMC i lokalny cache. Dokładna nazwa musi istnieć w OSM. Obiekty ograniczone do Polski, bez dokładnego przycinania granicy. Import ways bez pełnych multipoligonów, mosty i warstwy nie są dokładnie modelowane. Populacja fikcyjna. Bramy nadal przechodnie, schrony bez limitu pojemności. Brak kampanii i multiplayera. 5000 jednostek wymaga benchmarku. Nie kopiujemy zasobów oryginału.
