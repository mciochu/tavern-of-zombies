# S1C — wspólne reguły symulacji i czasu (0.5.3)

Baza: 3911b8f161395058f954bac36604ee0c98a6fb64. Zakres: CORE-05/06, AUD-F04/F09. CORE-06 otrzymuje D (działająca podstawa). CORE-05 pozostaje P: wspólna warstwa reguł i jeden pipeline, ale nadal istnieją różne adaptery ruchu i geometrii. Nie deklarujemy identycznych zachowań wszystkich scenariuszy.

## Kontrakty

- systems.ts jest wspólnym punktem kroku: indeks przestrzenny, przygotowanie nawigacji, walka, iteracja osób, następnie GameSession rozlicza wynik. SurfaceMovement przygotowuje adapter ruchu zamiast wywoływać osobną walkę i osobną pętlę sesji. Kolejność infekcji, ruchu i ochrony nadal wymaga S1D.
- combat/system.ts to jeden resolver: metry, czas odnowienia, widoczność, najbliższy żywy cel, rozstrzygnięcie remisu po ID, wspólne obrażenia i eliminacja. Raster korzysta z raycast, wektor z Ground.lineOfSight. Oba dopuszczają ostrzał nad wodą i blokują go przez ściany, budynki i bariery. Renderer bierze ten sam zasięg z rejestru.
- unit-rules.ts: infekcja, HP, panika, pojedyncze rozliczenie uratowania i eliminacji, aktualizacja indeksu, zdarzenia. Wspólne wyszukiwanie kontaktów i widocznych zagrożeń. Ochrona w strefie nadal używa dotychczasowej semantyki saved — trwała populacja w S2.
- time.ts: każde okno kroku obejmuje terminy w ((tick-1)*tickMs, tick*tickMs]. Przekroczenie kilku terminów rozlicza kilka strzałów/ataków. Nie gromadzimy strzałów z okresu bez celu. Szansa infekcji w czasie t: 1-(1-p125)^(t/125); p125 to ograniczona do [0,1] szansa dla 125 ms. Przy innych tickMs nie gwarantujemy identycznej sekwencji RNG, ruchów ani wyniku kontaktów.
- Parametry bazowe zachowują fikcyjny balans wektora: cywil 7 m/s, panika 9 m/s, zombie 5 m/s przed modyfikatorem terenu; panika 750 ms zaokrąglona w górę do kroku; guard 30 m/250 ms, heavy 48 m/375 ms; uszkodzenie muru co 250 ms; okres odświeżenia pola raster 625 ms. Domyślna długość operacji 300 s niezależnie od tickMs (jawnie przekazany maxTicks zachowuje znaczenie).
- Raster ma nominalną komórkę 6 m, zachowuje skokowy ruch i zapisuje resztę dystansu travelMetres. Wspólna prędkość i modyfikator terenu zamiast starego ruchu o całą kratkę na tick. Kontakt i atak muru mają tolerancję co najmniej jednej kratki, bo raster nie reprezentuje pozycji ułamkowych. Wektor pozostaje ciągły. Wybór drogi i źródła nawigacji nie są jeszcze identyczne; różne wyniki obu map są możliwe.
- Zapis v1 rozszerzono o opcjonalne rulesetVersion=2 oraz travelMetres. Stare zapisy bez tych pól wczytują się z zachowaniem osób, budżetu, seeda i bieżącego kroku; brak reszty dystansu oznacza zero. Kontynuacja używa nowych zasad, nie gwarantuje identycznego wyniku jak 0.5.2. Nie przeliczamy starego przebiegu epidemii. Powtórki nowej wersji deterministyczne na obu adapterach.
- Zmiana zachowania demo (spowolnienie skoków, osłony, wspólny atak muru, inne remisy celów) jest celowa. Nie zmieniano grafiki ani katalogu jednostek.

## Dowody

test/shared-rules.test.js: 12 nowych prób — terminy dla kroków 8–1000 ms, prawdopodobieństwo dla jednakowego czasu ekspozycji, liczba strzałów na dwóch adapterach, zasięg i przeszkody, bilans pojedynczych przejść, infekcja przez ścianę, panika i dystans, migracja, 30/60 FPS, deterministyczny zapis/replay oraz atak muru i remis po ID. AUD-T006/007/037/044/090 potwierdzone w kontrolowanych fixture. To nie jest dowód zgodności pełnej rozgrywki między mapami.

## Krótki benchmark

Janik, seed 42, 20 kroków, średnia bez pierwszego. Porównanie z udokumentowanym 0.5.1 (nie z równoczesnym przebiegiem 0.5.2). Wyniki ms:

| Populacja | Tryb       |  0.5.1 |  0.5.3 |
| --------: | ---------- | -----: | -----: |
|       650 | Bez strefy |  13,10 |  13,86 |
|       650 | Otwarta    |  21,39 |  21,85 |
|       650 | Zamknięta  |  11,72 |  11,50 |
|      5000 | Bez strefy |  77,76 |  75,49 |
|      5000 | Otwarta    | 109,22 | 111,96 |
|      5000 | Zamknięta  |  70,31 |  71,68 |

Wyniki są zbliżone, nie stanowią dowodu braku regresji p95/p99 ani długotrwałej wydajności. Pierwszy krok 148–255 ms. Nawigacja i optymalizacja pozostają S1E.

## Następny etap

S1D: kolejność ruchu, kontaktów, infekcji, oceny bezpieczeństwa i rozliczenia; testy AUD-F05 i AUD-T069/098. Nie zamykać całego S1.
