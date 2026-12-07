# Architektura Tavern of Zombies

## Sesja i symulacja

`src/simulation/game.ts` udostępnia `GameSession` dla przeglądarki i Node.js. Sesja przechowuje stan świata, rejestr encji, RNG, polecenia i zdarzenia. Wymiana sesji zamyka poprzednią. `FixedClock` zarządza tempem, pauzą, limitem zaległych kroków i współczynnikiem interpolacji, a `step()` pozwala uruchomić symulację bez zegara i przeglądarki. Domyślna długość kroku wynosi 125 ms.

Podczas kroku silnik odtwarza przestrzenny indeks zajętości, odświeża odpowiednie pola przepływu, rozwiązuje walkę, infekcję i ruch, usuwa zakończone encje i ustala wynik. Indeks rozróżnia cywilów i zombie, aktualizuje zajętość w trakcie kroku i zachowuje kolejność kontaktów. Cywile i zombie korzystają ze wspólnych pól przepływu. Wariant A\* z kosztami terenu i cache jest dostępny przez `GameSession.route()`. Barykady zwiększają rewizję terenu. Zmiana rewizji unieważnia trasy i wymaga ponownego obliczenia globalnych pól przepływu.

Polecenia lokalne są walidowane i wykonywane synchronicznie na granicy kroku. Log zawiera numer kroku, kolejność i identyfikator gracza. Zdarzenia są emitowane po wykonaniu operacji. `GameSession.load()` odczytuje JSON w formacie v1, a `GameSession.replay()` odtwarza przebieg z mapy, konfiguracji i logu. Snapshot obejmuje także kolejność encji, RNG i cache pól przepływu. Suma kontrolna służy wykrywaniu rozbieżności symulacji.

## Świat, przeglądarka i dane

`World` przechowuje wektory, raster nawigacyjny oraz opcjonalne granice geograficzne. Importer może rasteryzować jedną geometrię w różnych rozdzielczościach. `MapProvider` i `MapImporter` oddzielają źródło danych od sesji. Aktywnym źródłem jest Overpass. Adapter próbuje regionalnego endpointu dla Europy, a po błędzie korzysta z endpointu zapasowego. Wyszukiwanie ogranicza zapytanie do obszaru obejmującego Polskę i skrawki krajów przygranicznych. Geometria jest pobierana według prostokąta wybranej mapy. Import co najmniej 500 obiektów trafia do Web Workera, a bufor rastra wraca przez transfer własności. Adapter potrafi wykonać import w głównym wątku przy braku workera lub awarii.

Canvas 2D używa sektorów i unieważnia kafelki po lokalnych edycjach terenu. Symulacja wykonuje kroki także dla jednostek poza widokiem. Renderer płynnie interpoluje aktualną i poprzednią pozycję. Opcja `?debug=1` pokazuje granice sektorów, FPS, TPS, liczbę zapytań i czasy systemów. Zapis aktywnej rozgrywki jest lokalny dla przeglądarki.

## Zakres techniczny

Rzeczywiste mapy używają współrzędnych ciągłych. Budynki, woda, ogrodzenia, mosty i pola wpływają na symulację przez geometrię OpenStreetMap. Zasięgi i prędkości są skalowane w metrach, a kliknięcie umieszcza obronę w wybranym punkcie. Pola nawigacji wskazują kierunek, geometria sprawdza każdą próbę ruchu, widoczność oraz możliwość budowania. Stare zapisy map rzeczywistych dostają pozycje ciągłe w najbliższym dostępnym miejscu. Fikcyjna mapa demo zachowuje zasady wariantu rastrowego. Rejestr encji przechowuje dane w obiektach TypeScript. Obecne reguły AI są rozdzielone na cywilów i zombie, a parametry są współdzielone w konfiguracji.

Sieciowy transport, asynchroniczna kolejka poleceń, pełna fizyka obiektów, hierarchiczny pathfinding, pełny ECS, katalog PRNG/TERYT, WebGL i worker symulacji pozostają poza aktualną implementacją. Format snapshotu akceptuje v1, czyli pierwszą wersję zapisów. Wielkość interaktywnych scenariuszy jest ograniczona opcjami w HUD-zie. Wyniki headless opisano w [BENCHMARKS.md](BENCHMARKS.md).

## Widok mapy

Domyślna plansza to Janik 600 × 600 m. Geometria startowa pochodzi z OpenStreetMap (ODbL), dane z 6 grudnia 2026. Kafle OSM są pobierane dla widocznego fragmentu mapy. Przy braku kafli grę można prowadzić nad wektorową kopią geometrii. Widok taktyczny map rzeczywistych pokazuje bezpośrednio geometrię wykorzystywaną do kolizji. Jeśli w danych OSM nie ma szerokości drogi albo cieku, silnik dobiera szerokość z klasy obiektu.

## Duże mapy i budynki

Import obsługuje obszary do 10 × 10 km. Największy wariant pobiera cztery kwadranty, scala elementy po typie i identyfikatorze OSM, a wynik rzutuje jeden raz na wspólne współrzędne. W razie błędu dostawcy większy fragment można podzielić na cztery mniejsze. Importery przekazują geometrię do Web Workera. Powiększenie dużego obszaru zachowuje szczegóły widocznych wektorów. Zapis korzysta z IndexedDB. Aplikacja odczytuje także starsze zapisy z localStorage.

Każdy obrys budynku może mieć identyfikator OSM, typ oraz listę zastosowań. Przy klasyfikacji najpierw używany jest aktualny sposób użytkowania zapisany na obrysie, następnie punkty usług wewnątrz obrysu, zgodne dane terenu instytucji i konstrukcyjny typ budynku. Punkt usługi poza obrysem nie zmienia sąsiedniego obiektu. Pola `roles` w rejestrze budynków określają możliwe zastosowania przyszłych systemów, takich jak produkcja, zapasy, leczenie i nauka.

## Sieć dróg i oznaczenia budynków

Drogi są importowane jako osie z szerokością i, jeśli OpenStreetMap dostarcza obrys, jako wielokąty. Widok rysuje obramowania całej sieci przed wypełnieniami, dzięki czemu połączone odcinki nie tworzą poprzecznych szwów na skrzyżowaniach. Mosty są rysowane ponad wodą. Parametry przejścia uwzględniają nawierzchnię, a pole nawigacji szacuje koszt w czasie. Obrysy budynków i legenda korzystają ze wspólnej palety dla typów użytkowych.
