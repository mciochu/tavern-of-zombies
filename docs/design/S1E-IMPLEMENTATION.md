# S1E — graf przejść, cache i wydajność (0.5.5)

Baza: 14be7c85586d3e768b06806ebbb2812bed33a198. Zakres AUD-F06/F07, WORLD-10, QA-03/04. WORLD-10 otrzymuje P, ponieważ jest to graf dla istniejących pieszych, nie wszystkie przyszłe profile. QA-03 i QA-04 otrzymują D jako działające narzędzia pomiarowe. CORE-05 nadal P.

## Problem i rozwiązanie

Wersja 0.5.4 ograniczała siatkę do 210×210. Na mapie 10 km krok około 47,6 m może ominąć fizycznie istniejący most o szerokości 4 m. Odtworzono brak trasy na syntetycznej mapie (dwa brzegi, wąski most, brak alternatywy). Wersja 0.5.5 znajduje i pozwala prześledzić legalną trasę przez most.

- Dwupoziomowa reprezentacja: zgrubny graf regularny do 44100 węzłów i rzadkie dokładne węzły portalowe. Gdy odstęp siatki przekracza 6 m, dodajemy próbki osi mostów, dróg, obrysów budynków/barier i wejść do stref. Mosty i strefy mają pierwszeństwo. Każde połączenie sprawdza Ground.clear; brak upraszczania kolizji lub pogrubiania drogi. Długość i modyfikator nawierzchni wyznaczają koszt.
- Próbki obrysów są przesunięte o 0,6 m (dla bariery liniowej dodatkowo promień). To heurystyka dla wąskich przejść, nie pełna triangulacja przestrzeni ani kompletna nawigacja hierarchiczna HPA\*. Limit do 12000 dodatkowych węzłów, 64 na komórkę zgrubną; 2048 próbek obrysów. Nie gwarantujemy kompletności grafu w dowolnej zwartej zabudowie. Krótsze i dokładniejsze mapy zachowują poprzednią siatkę.
- Dwa pola kosztów (cywile jako cele zombie oraz schrony/otwarte wejścia) współdzielą graf i kolejki. Każdy punkt celu jest przypisywany do osiągalnego węzła. Jeżeli zbiór węzłów źródłowych i rewizja są identyczne, pole jest ponownie wykorzystywane. Aktualne dokładne pozycje celów przy portalach pozostają aktualizowane. Cache jest wyliczalny i nie jest zapisywany. Nie stosujemy opóźnionego odświeżania na podstawie FPS ani niedeterministycznego czasu.
- Konserwatywny certyfikat pustej komórki pozwala pominąć kosztowne sprawdzenie odcinka tylko gdy w całym jej prostokącie brak nachodzącego obrysu przeszkody i barykady. W pozostałych przypadkach pełna geometria. Współrzędne węzłów i indeksy sąsiadów preliczone. Kolejki całkowitoliczbowe są ponownie wykorzystywane, źródła deduplikowane. Koszty krawędzi mieszczą się w 128-kubełkowej kolejce.
- Zmiana barykady/bramy lokalnie unieważnia węzły głównej siatki i połączenia w obszarze jej starej i nowej pozycji. Po zmianie rewizji pola są nieważne; target odrzuca stare tablice. Graf dodatkowych portali jest jeszcze przebudowywany w całości. Test porównuje lokalną naprawę z pełną rekonstrukcją także przy przesunięciu i usunięciu przeszkody.
- Na dużych mapach ograniczamy krok ruchu do dystansu wybranego celu, aby nie przeskakiwać dokładnego punktu. Zapis v1 rozszerzony o rulesetVersion=4; starsze zapisy zachowują stan, ale kontynuacja wykorzystuje nową nawigację. Replay nowej wersji deterministyczny. Dotychczasowa pamięć paniki, walka, koszty, status populacji i UI pozostają.

## Pomiary

Skrypty benchmarks/navigation.mjs (domyślnie pełna operacja, opcjonalne population, tick cap, mode) oraz benchmarks/route-cache.mjs. Surowe wyniki w benchmarks/navigation-s1e.json. Node 24, ten sam VPS, sekwencyjne wykonanie przed/po, bez izolacji CPU, po jednym pomiarze. Mapa Janika, seed 42, otwarta strefa, ten sam skrypt; z checksum usunięto wyłącznie numer rulesetVersion. Ten sam wynik końcowy i checksum w obu porównaniach. Dla tej mapy nie aktywowano dodatkowych portali.

| Populacja |          Kroki | Metryka              |    0.5.4 |   0.5.5 |
| --------: | -------------: | -------------------- | -------: | ------: |
|       650 |  1442 (koniec) | średnia ms           |    12,70 |    6,74 |
|       650 |           1442 | p50 ms               |    10,69 |    4,32 |
|       650 |           1442 | p95 ms               |    19,94 |   16,49 |
|       650 |           1442 | p99 ms               |    29,26 |   22,80 |
|       650 |           1442 | max ms               |   199,46 |  230,11 |
|       650 |           1442 | nawigacja łącznie ms | 12674,62 | 3550,03 |
|      5000 | 100 (niepełna) | średnia ms           |   103,12 |   99,67 |
|      5000 |            100 | p95 ms               |   131,04 |  132,80 |
|      5000 |            100 | p99 ms               |   146,97 |  151,70 |
|      5000 |            100 | max ms               |   290,58 |  320,69 |
|      5000 |            100 | nawigacja łącznie ms |  1847,22 | 1191,50 |

650: 46,9% krótszy średni krok, około 72% mniej czasu na nawigację. Checksum a9d9cd20. 1641 trafień cache, 1207 przeliczeń. 5000: 3,3% krótszy średni krok, około 35,5% mniej czasu na nawigację, lecz p95/p99 i max gorsze. Checksum 7036b0a8. Budżet 125 ms nadal przekraczany; teraz dominują decyzje AI. Heap delta wzrosła w obu próbach, w szczególności przy 5000 osobach; pomiar bez wymuszenia GC nie pozwala wnioskować o pamięci ustalonej ani wycieku. Wymaga dalszego profilowania. Nie deklarujemy 25/50/100 tys. ani wydajności pełnej mapy 10 km.

Mikrobenchmark 100 powtórzeń niezmienionych celów: bez cache 220,84 ms, z cache 7,10 ms, identyczne pola, 99 trafień. To porównanie jednego obliczenia, nie FPS całej gry. Pierwsze podejście z portalami dla wszystkich map pogorszyło wyniki, dlatego ograniczono je do rzadkiej siatki i dodano certyfikat pustej komórki.

## Dowody i ograniczenia

test/navigation-s1e.test.js: 10 prób, w tym pełna ścieżka wąskiego mostu i nieotagowanego przejścia między obrysami, dwie rozdzielczości mapy 10 km, mała strefa, zamknięcie/otwarcie bramy, nieosiągalny cel, cache, lokalna rekonstrukcja i deterministyczne odtworzenie zapisu. AUD-T055/058/060/063/064/169/170 zaliczone w tych fixture. Testy 10 km są syntetyczne, nie dowodem kompletności geografii Polski. Nadal brak pełnych profili pojazdów/pływania, grafu portali sektorowych z lokalnymi komponentami, przepustowości i unikania zatłoczenia, lokalnej przebudowy dodatkowych portali oraz długich benchmarków 5000+ i gęstych rzeczywistych map. Nie zamykać całego WORLD-10 ani S1.

## Następny etap

S1F: fazowa organizacja HUD, rejestr narzędzi, inspektor, czytelne informacje o przyczynie blokady i ograniczenie chaosu. S2: trwała populacja i budynki. Dalsza optymalizacja decyzji AI i pełna hierarchia nawigacji pozostają w otwartych zadaniach WORLD-10/CIV-05/QA.
