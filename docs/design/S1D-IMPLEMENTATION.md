# S1D — deterministyczne fazy kroku (0.5.4)

Baza: f51f99e877a1a134c5f03f527ca64952fac09b32. Zakres AUD-F05, CORE-05, ZONE-09, AUD-T069/098. ZONE-09 otrzymuje D (działająca podstawa). CORE-05 pozostaje P, ZONE-10 pozostaje M.

## Defekty przed zmianą

Na 0.5.3 trzy osoby ustawione w sąsiednich komórkach, pierwsza zakażona, mogły zakazić obie pozostałe w jednym ticku: nowo zakażona osoba była przetwarzana od razu jako źródło. Drugi eksperyment: zamknięta strefa, cywil o wcześniejszym ID, mur niszczony przez zombie podczas tego samego kroku. Strefa kończyła krok jako breached, lecz cywil był już saved. Oba testy wykazały nieprawidłowy wynik przed zmianą. Po zmianie kolejności ruchu doprecyzowano pozycję atakującego przy konkretnym segmencie w drugim fixture.

## Kontrakt kroku

1. Indeks przestrzenny ze stanu na początku ticku.
2. Przygotowanie nawigacji i widoku ochrony do podejmowania decyzji.
3. Wszystkie jednostki planują ruch z tych samych pozycji początkowych. Zapis poprzednich pozycji do interpolacji; zmieniać można tylko indywidualne dane planowania (panika, reszta dystansu), nie pozycje, HP ani rodzaj osoby.
4. Zatwierdzenie MovementIntent w stabilnej kolejności sesji i aktualizacja indeksu. Raster planuje kolejne legalne komórki na lokalnej pozycji, a wektor wyznacza ciągły odcinek z kontrolą geometrii.
5. Walka obronna korzysta z nowych pozycji. Wyeliminowane zombie nie atakują muru i nie zakażają.
6. Lista pozostałych zombie zostaje ustalona przed atakiem na obwód i kontaktami. Rozliczenie uszkodzeń obwodu w kolejności encji. Zniszczenia są widoczne w geometrii tego samego kroku.
7. Kontakty na aktualnych pozycjach po uszkodzeniach. Nowo zakażone osoby nie należą do listy źródeł i nie zakażają ani nie poruszają się jako zombie do następnego ticku. Kolejne kontakty z tą samą zakażoną osobą nie tworzą drugiej przemiany. Otwarcie przejścia przez zniszczenie może umożliwić kontakt w tym samym kroku.
8. Nowy widok ochrony wyliczany z aktualnych pozycji, stanu obwodów i zakażeń. Jeżeli schron lub strefa są nadal uprawnione, cywil przechodzi do saved. Nie używać widoku przygotowania nawigacji do punktacji. Zniszczony obwód blokuje zaliczenie, a eliminacja ostatniego zombie z zamkniętego obwodu umożliwia zaliczenie w tym samym kroku.
9. GameSession usuwa terminalne encje i oblicza wynik oraz bilans.

Wybór priorytetu jest decyzją projektową: ruch przed walką, walka przed atakiem obwodu, atak przed kontaktem, kontakt przed ochroną. Nie próbujemy udawać jednoczesności fizycznej zdarzeń wewnątrz kroku. Przy dużych tickMs nadal sprawdzamy kontakt na pozycjach końcowych, a nie wszystkie przecięcia trajektorii. Nie zmieniano kosztów, uzbrojenia ani grafiki. Decyzje AI nadal używają różnych algorytmów tras, a cache nawigacji jest kolejnym zadaniem S1E.

## Moduły

- simulation/movement-intent.ts — kontrakt i zastosowanie zamiaru ruchu, bez mieszania z zakażeniem.
- simulation/protection.ts — aktualny widok ochrony i końcowe rozliczenie.
- simulation/systems.ts — jedna kolejność faz dla obu adapterów. Metryki rozdzielone na spatial, navigation, decisions, movement, combat, wallDamage, infection, protection (zamiast wspólnego aiMovement).
- civilians/system.ts, infection/system.ts i simulation/surface-movement.ts — planowanie, bez bezpośredniej ewakuacji/infekcji/ataku na mur.

Snapshot pozostaje v1, rulesetVersion=3. Odczyt zapisu bez rulesetVersion lub z wartością 2 zachowuje stan, kontynuuje na nowych zasadach; stara epidemia nie jest przeliczana. Powtórki nowego ruleset są deterministyczne. Nie obiecujemy identycznych powtórek z dawnych wersji. Nie cofamy wcześniejszych historycznych saved.

## Dowody

test/tick-phases.test.js: 10 nowych testów: jedna generacja infekcji na krok, zniszczenie obwodu przed ochroną, martwy atakujący, kontakt przy schronie, pozycje po ruchu, wspólne pozycje do decyzji, zgodność zapisu i replay, zakażenie w zamkniętej strefie, eliminacja ostatniego zagrożenia w obwodzie oraz przejście open → infected przed końcową klasyfikacją. AUD-T069 i AUD-T098 mają bezpośrednie próby. Nie zamykać ZONE-10: chronieni nadal używają stanu saved, a trwały model populacji będzie w S2.

## Krótkie pomiary

Janik, seed 42, 20 ticków, średnia bez pierwszego, porównanie z udokumentowanym 0.5.3:

| Populacja | Tryb       | 0.5.3 (ms) | 0.5.4 (ms) |
| --------: | ---------- | ---------: | ---------: |
|       650 | Bez strefy |      13,86 |      12,92 |
|       650 | Otwarta    |      21,85 |      20,73 |
|       650 | Zamknięta  |      11,50 |      11,12 |
|      5000 | Bez strefy |      75,49 |      78,43 |
|      5000 | Otwarta    |     111,96 |     113,12 |
|      5000 | Zamknięta  |      71,68 |      70,64 |

Pierwsze kroki 151–281 ms. Nie jest to dowód długotrwałej wydajności ani braku regresji p95/p99, a zmiana reguł może zmienić przebieg epidemii. S1E nadal priorytetowy.

## Następny etap

S1E: AUD-F06/F07, WORLD-10, QA-03/04. Najpierw porównywalny benchmark i profilowanie; następnie poprawa dostępności małych przejść na dużych mapach, hierarchiczne portale, ograniczenie przeliczania pól i buforów. Nie zamykać całego S1.
