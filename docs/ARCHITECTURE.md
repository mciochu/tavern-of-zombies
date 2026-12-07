# Architektura 0.2

TypeScript strict, ES modules, Canvas 2D, esbuild, Node 24, HTML/CSS. Brak frameworka UI i zależności runtime; narzędzia deweloperskie TypeScript, esbuild i Prettier. Jeden kod symulacji bez DOM, czasu rzeczywistego, sieci i Math.random. Nie wprowadzamy ECS/WebGL/workerów zanim benchmark uzasadni koszt.

## Kierunek zależności

app -> UI, render, maps, simulation
simulation -> systemy domenowe, world, navigation, scenario, core
systemy -> kontrakty simulation/types, world, core
maps -> world, i18n (adapter sieci)
render i UI -> stan symulacji; nie implementują reguł gry.

## Tick

1. Budowa aktualnego indeksu jednostek.
2. Przeliczenie pól ruchu co 5 kroków lub po zmianie terenu.
3. Walka posterunków.
4. Infekcja, ruch zombie, panika i ewakuacja cywilów w stabilnej kolejności; indeks aktualizowany przy ruchu.
5. Usunięcie jednostek zakończonych, warunek końca.
6. Renderowanie niezależnie w requestAnimationFrame.

Stały krok 125 ms, seed scenariusza, brak losowości z zegara. Zmiana kolejności systemów zmienia wyniki deterministyczne, więc wymaga testów. Game posiada własną kopię siatki; geometria źródłowa jest traktowana jako niezmienna.

## Rozwój

Nowa jednostka/obrona: typ i konfiguracja w simulation/types i scenario/config, system reguł w domenie, tłumaczenie w i18n, render w Canvas, testy. Nowe mapy: implementuj MapProvider, nie zmieniaj symulacji. Docelowo lokalny gazetteer PRNG/TERYT oraz tile/cache backend. Statyczne teksty HTML są na razie po polsku, dynamiczne mają słownik. Testy API korzystają z wstrzykiwanego fetch. Multiplayer: przyszły adapter komend i snapshotów tego samego rdzenia; jeszcze brak protokołu, serializacji stanu i serwera autorytatywnego. Nie udostępniaj repozytorium lub plików roboczych z HTTP.
