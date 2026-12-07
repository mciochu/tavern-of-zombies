# Macierz interakcji i testów integracyjnych

Wszystkie poniższe przypadki są wymaganiami projektu; nie deklarujemy ich istnienia w oryginale ani obecnego przejścia testów.

| ID testu | Zależności        | Warunki                                     | Oczekiwany wynik                                     |
| -------- | ----------------- | ------------------------------------------- | ---------------------------------------------------- |
| INT-01   | POP-06, POP-09    | Chroniona grupa, przełamany mur             | Osoby wracają do zagrożonego stanu, bilans zachowany |
| INT-02   | ZONE-08, CIV-05   | Zewnętrzna strefa upada                     | Cel osiągalnej wewnętrznej bramy                     |
| INT-03   | EVAC-05, CIV-09   | Korytarz przecina zbiórkę                   | Zmiana intencji wyłącznie w przecięciu               |
| INT-04   | ZONE-06, EVAC-07  | Jedna brama zamknięta                       | Wybór drugiej lub jawny brak trasy                   |
| INT-05   | BLD-08, COM-10    | Budynek traci ochronę                       | Przeliczenie uprawnień do zaopatrzenia               |
| INT-06   | BLD-14, UI-05     | Przesunięcie poza premię                    | Atomowe rozliczenie różnicy                          |
| INT-07   | BLD-15, CTRL-13   | Jednostka planowana i wsparcie              | Premie dotyczą właściwych klas                       |
| INT-08   | WORLD-10, CTRL-07 | Rzeka oddziela najbliższą strefę            | Autobus wybiera osiągalny cel                        |
| INT-09   | DMG-04, INF-11    | Zerwany most izoluje zombie                 | Jawna reguła końca operacji, brak softlocka          |
| INT-10   | COM-06, COM-05    | Zmiana trudności                            | Obrażenia zgodne z regułami trybu                    |
| INT-11   | POP-06, CTRL-12   | Mobilizacja osoby                           | Brak duplikacji i podwójnej punktacji                |
| INT-12   | CORE-08, UI-06    | Zapis i cofnięcie planu                     | Poprawna migracja i bilans transakcji                |
| INT-13   | CORE-06, COM-09   | Zmiana tickMs                               | Czas przeładowania w sekundach niezmieniony          |
| INT-14   | NET-05, BLD-14    | Zmiana premii partnera                      | Koszt tylko u właściwego właściciela                 |
| INT-15   | QA-06, CORE-02    | FPS spada podczas epidemii                  | Wynik symulacji po N tickach identyczny              |
| INT-16   | POP-06, EVAC-09   | Zniszczenie pojazdu z pasażerami            | Każdy pasażer rozliczony dokładnie raz               |
| INT-17   | ZONE-09, INF-01   | Zakażenie wewnątrz obwodu w tym samym ticku | Brak fałszywego uratowania                           |
| INT-18   | UI-01, UI-12      | Gest przy aktywnym budowaniu                | Brak przypadkowej komendy                            |
| INT-19   | PROG-03, CORE-08  | Wczytanie z nieaktualnym loadoutem          | Jawne przypisanie lub zwrot bez utraty budżetu       |
| INT-20   | EDIT-08, WORLD-12 | Import błędnego pliku                       | Brak częściowej zmiany sesji                         |

Każdy test: fixture, seed, komendy, oczekiwane zdarzenia, bilans i checksum po odtworzeniu. Testy przeglądarkowe sprawdzają także dostępność przycisków, komunikaty i zgodność podglądu z wynikiem komendy.
