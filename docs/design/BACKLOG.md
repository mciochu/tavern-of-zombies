# Rejestr funkcji i kryteriów

Statusy i interpretacja: [README](README.md). Kryteria są propozycją projektu, nawet gdy inspirowane udokumentowanym zachowaniem oryginału. Wszystkie wymagają testów przed zamknięciem.

## CORE · etap 01

Kod bazowy: `src/simulation/game.ts`. Źródła domeny: DESIGN. Zależności: brak.

| ID      | Stan | Funkcja                               | Kryterium akceptacji                                                       |
| ------- | ---- | ------------------------------------- | -------------------------------------------------------------------------- |
| CORE-01 | D    | Jedna sesja headless                  | Ta sama komenda i seed dają ten sam checksum.                              |
| CORE-02 | D    | Zegar niezależny od FPS               | 30 i 60 FPS nie zmieniają wyniku po N tickach.                             |
| CORE-03 | D    | Historia komend                       | Odrzucona komenda nie trafia do logu.                                      |
| CORE-04 | D    | Snapshot RNG                          | Zapis w połowie epidemii daje identyczny dalszy wynik.                     |
| CORE-05 | P    | Wspólne reguły demo i mapy wektorowej | Obie mapy przechodzą identyczne scenariusze domenowe bez duplikacji reguł. |
| CORE-06 | P    | Jednostki miary i czas                | Zmiana tickMs nie zmienia oczekiwanej prędkości i tempa ognia w sekundach. |
| CORE-07 | P    | Walidacja snapshotów                  | Uszkodzona referencja encji lub strefy jest odrzucana.                     |
| CORE-08 | M    | Migracje wersjonowane                 | Fixture 0.1–0.5 przechodzi udokumentowaną migrację.                        |
| CORE-09 | M    | Dziennik zdarzeń domenowych           | Każde zakażenie, uratowanie i śmierć ma unikalne zdarzenie.                |
| CORE-10 | D    | Stabilne ID konstrukcji               | Przesunięcie obiektu nie zmienia jego ID.                                  |
| CORE-11 | M    | Jednolity rejestr konfiguracji        | Każda definicja ma ID, jednostki i walidację.                              |
| CORE-12 | M    | Diagnostyka invariantów               | Test wykrywa zniknięcie osoby oraz ujemny budżet.                          |

## WORLD · etap 02

Kod bazowy: `src/world/import-osm.ts`. Źródła domeny: S,DESIGN. Zależności: CORE-05.

| ID       | Stan | Funkcja                    | Kryterium akceptacji                                    |
| -------- | ---- | -------------------------- | ------------------------------------------------------- |
| WORLD-01 | D    | Wektory budynków           | Obrys i otwory zachowują geometrię fixture.             |
| WORLD-02 | D    | Drogi i nawierzchnie       | Szerokość z tagu ma pierwszeństwo.                      |
| WORLD-03 | P    | Mosty i tunele             | Przejście nad wodą istnieje tylko na połączonym moście. |
| WORLD-04 | P    | Granica gry                | Jednostki nigdy nie wychodzą poza aktywny obszar.       |
| WORLD-05 | P    | Mapa 10 km                 | Cztery kwadranty dają wspólną projekcję bez duplikatów. |
| WORLD-06 | P    | Wyszukiwanie wsi           | Wynik ma jednoznaczne ID i położenie w Polsce.          |
| WORLD-07 | M    | PRNG i SIMC                | Dwie miejscowości o tej samej nazwie można rozróżnić.   |
| WORLD-08 | M    | Cache map                  | Powtórne wczytanie działa offline z wersją danych.      |
| WORLD-09 | M    | Brak danych geograficznych | Pusty obszar nie jest sztucznie zapełniany.             |
| WORLD-10 | M    | Jednolity graf przejść     | Zamknięcie mostu aktualizuje wszystkie profile ruchu.   |
| WORLD-11 | M    | Wysokość i poziomy         | Wysokość estymowana jest oznaczona osobno od tagowanej. |
| WORLD-12 | M    | Pochodzenie geometrii      | Eksport zawiera dostawcę, datę, licencję i zakres.      |

## BLD · etap 02

Kod bazowy: `src/world/buildings.ts`. Źródła domeny: G1,P2,DESIGN. Zależności: WORLD-01.

| ID     | Stan | Funkcja                | Kryterium akceptacji                                          |
| ------ | ---- | ---------------------- | ------------------------------------------------------------- |
| BLD-01 | D    | Rozpoznawanie funkcji  | Szkoła i sklep w jednym obrysie zachowują obie funkcje.       |
| BLD-02 | P    | Inspektor budynku      | Wyświetla ID, typ, źródło, stan i rzeczywiste funkcje.        |
| BLD-03 | M    | Stan budynku           | Stan operacyjny niezależny od niezmiennych danych OSM.        |
| BLD-04 | M    | Pojemność              | Szacowana pojemność opisana i ograniczona konfiguracją.       |
| BLD-05 | M    | Wejścia                | Dostępny punkt wejścia nie przecina ściany.                   |
| BLD-06 | M    | Punkty obronne         | Garnizon jest przypięty do stabilnego ID budynku.             |
| BLD-07 | M    | Zajętość               | Dwa obiekty nie zajmują tego samego stanowiska bez reguły.    |
| BLD-08 | M    | Przynależność do stref | Częściowe pokrycie obliczane geometrycznie.                   |
| BLD-09 | M    | Aktywacja funkcji      | Brak warunków wyjaśniony w inspektorze.                       |
| BLD-10 | M    | Broadcast              | Aktywna funkcja wskazuje cywilom osiągalne wejście.           |
| BLD-11 | M    | Policja                | Wywołana jednostka ma poprawne miejsce startowe.              |
| BLD-12 | M    | Milicja                | Konwersja osoby nie tworzy duplikatu populacji.               |
| BLD-13 | M    | Radio                  | Premia zasięgu znika po dezaktywacji.                         |
| BLD-14 | M    | Budżet                 | Zmiana zasięgu premii przelicza cenę atomowo.                 |
| BLD-15 | M    | Dowodzenie             | Premia dotyczy właściwej kategorii jednostek.                 |
| BLD-16 | M    | Zaopatrzenie           | Premia przeładowania jest widoczna w statystykach.            |
| BLD-17 | M    | Zbrojownia             | Modyfikator stosuje się wyłącznie do uprawnionego stanowiska. |
| BLD-18 | M    | Naprawa                | Naprawa zmienia HP i rozlicza koszt.                          |
| BLD-19 | M    | Medycyna               | Efekt medyczny ma jawne ograniczenia i test.                  |
| BLD-20 | M    | Stacja ewakuacji       | Przepustowość ogranicza liczbę wywożonych osób.               |

## POP · etap 02

Kod bazowy: `src/simulation/game.ts`. Źródła domeny: G2,DESIGN. Zależności: BLD-04.

| ID     | Stan | Funkcja                   | Kryterium akceptacji                                                                         |
| ------ | ---- | ------------------------- | -------------------------------------------------------------------------------------------- |
| POP-01 | P    | Populacja początkowa      | Suma przydziałów jest równa konfiguracji.                                                    |
| POP-02 | M    | Populacja według budynków | Większa zabudowa mieszkalna zwiększa udział mieszkańców.                                     |
| POP-03 | M    | Rozkład poza budynkami    | Osoby na ulicach nie są liczone drugi raz.                                                   |
| POP-04 | M    | Wychodzenie z budynków    | Każdy spawn ma przechodnią pozycję.                                                          |
| POP-05 | M    | Stan osoby                | W budynku, na zewnątrz, chroniona, w transporcie, ewakuowana, zakażona, martwa są rozłączne. |
| POP-06 | M    | Bilans populacji          | Każdy tick zachowuje liczbę osób z uwzględnieniem jawnych dopływów.                          |
| POP-07 | M    | Pojemność miejsca         | Brak wolnego miejsca kieruje do alternatywy.                                                 |
| POP-08 | M    | Ewidencja chronionych     | Chroniony cywil pozostaje w stanie sesji.                                                    |
| POP-09 | M    | Utrata ochrony            | Przełamanie strefy reaktywuje zagrożonych cywilów.                                           |
| POP-10 | M    | Wynik końcowy             | Chronieni i wywiezieni są raportowani oddzielnie.                                            |

## CIV · etap 03

Kod bazowy: `src/simulation/surface-movement.ts`. Źródła domeny: P1,P2,G2. Zależności: POP-05.

| ID     | Stan | Funkcja                      | Kryterium akceptacji                                               |
| ------ | ---- | ---------------------------- | ------------------------------------------------------------------ |
| CIV-01 | P    | Percepcja zagrożenia         | Pojedynczy widoczny zombie wywołuje reakcję.                       |
| CIV-02 | M    | Wczesne odsunięcie           | Cywil omija zagrożenie zanim zacznie paniczny bieg.                |
| CIV-03 | P    | Panika                       | Czas paniki jest niezależny od FPS i tickMs.                       |
| CIV-04 | M    | Bezpieczny kierunek          | Cel nie wymusza ruchu prosto ku zagrożeniu.                        |
| CIV-05 | P    | Wybór osiągalnej bramy       | Najbliższa niedostępna brama nie blokuje wyboru innej.             |
| CIV-06 | M    | Cel spokojnego cywila        | W pobliżu wejścia cywil sam wybiera ochronę.                       |
| CIV-07 | M    | Reakcja na ogień             | Strefa pożaru jest unikana.                                        |
| CIV-08 | M    | Zachowanie przy przeszkodzie | Zamiast oscylować cywil wybiera alternatywę.                       |
| CIV-09 | M    | Priorytety intencji          | Panika, korytarz, zbiórka i transport mają jawne reguły.           |
| CIV-10 | M    | Pamięć celu                  | Cel nie zmienia się co tick bez istotnej przyczyny.                |
| CIV-11 | M    | Zatory                       | Test wąskiego przejścia mierzy przepustowość i brak zakleszczenia. |
| CIV-12 | M    | Rozdzielenie tłumu           | Brak regularnych skoków i przenikania przez ściany.                |
| CIV-13 | M    | Powrót do spokoju            | Zanik zagrożenia prowadzi do stabilnego zachowania.                |

## ZONE · etap 03

Kod bazowy: `src/defense/zones.ts`. Źródła domeny: P1,P2,G2,DESIGN. Zależności: POP-08.

| ID      | Stan | Funkcja                      | Kryterium akceptacji                                                  |
| ------- | ---- | ---------------------------- | --------------------------------------------------------------------- |
| ZONE-01 | D    | Wielokąt obrony              | Samoprzecięcie jest odrzucone.                                        |
| ZONE-02 | D    | Atomowa budowa               | Nieudany segment nie zmienia budżetu.                                 |
| ZONE-03 | D    | Niszczalne segmenty          | Zniszczenie aktualizuje kolizje.                                      |
| ZONE-04 | P    | Brama                        | Otwarcie i zamknięcie zmienia przechodniość.                          |
| ZONE-05 | M    | Przepustowość bram           | Cywile przechodzą bez ręcznego zamykania każdej bramy.                |
| ZONE-06 | M    | Wiele wejść                  | Każda brama ma ID, stan i osiągalne podejście.                        |
| ZONE-07 | M    | Budynek jako fragment obwodu | Nie ma szczeliny między ścianą i barykadą.                            |
| ZONE-08 | M    | Zagnieżdżenie                | Przełamana zewnętrzna strefa nie dezaktywuje wewnętrznej.             |
| ZONE-09 | P    | Wykrywanie zagrożenia        | Stan jest aktualny po zmianie pozycji lub infekcji w tym samym ticku. |
| ZONE-10 | M    | Zarządzanie chronionymi      | Przebywanie w strefie nie oznacza trwałej ewakuacji.                  |
| ZONE-11 | D    | Edycja obwodu                | Zmiana granic aktualizuje koszt, bramy i przynależność.               |
| ZONE-12 | M    | Naprawy                      | Uszkodzony segment można przywrócić według reguł fazy.                |
| ZONE-13 | M    | Pojemność strefy             | Przepełnienie ma jawny skutek.                                        |
| ZONE-14 | M    | Podgląd pokrycia             | Budynki objęte obrysem są wyróżnione przed zatwierdzeniem.            |

## EVAC · etap 03

Kod bazowy: `src/civilians/system.ts`. Źródła domeny: P1,P2,G2. Zależności: CIV-09,ZONE-10.

| ID      | Stan | Funkcja               | Kryterium akceptacji                                                          |
| ------- | ---- | --------------------- | ----------------------------------------------------------------------------- |
| EVAC-01 | P    | Punkt schronienia     | Wejście nie powoduje fałszywego zaliczenia wywozu.                            |
| EVAC-02 | M    | Korytarz              | Cywile wewnątrz pasa zmierzają w wyznaczonym kierunku po przechodnim terenie. |
| EVAC-03 | M    | Szerokość korytarza   | Zmiana szerokości zmienia obszar i koszt.                                     |
| EVAC-04 | M    | Punkt zbiórki         | Osoby w zasięgu dostają osiągalny cel.                                        |
| EVAC-05 | M    | Przecięcie narzędzi   | Korytarz przekierowuje tylko osoby w części wspólnej.                         |
| EVAC-06 | M    | Koniec korytarza      | Brak oscylacji po dotarciu.                                                   |
| EVAC-07 | M    | Przekierowanie        | Nieosiągalny cel ma alternatywę lub jawny brak trasy.                         |
| EVAC-08 | M    | Ewakuacja stała       | Stacja wywozi osoby z ograniczoną przepustowością.                            |
| EVAC-09 | M    | Ewakuacja transportem | Załadunek i wyładunek zachowują bilans populacji.                             |
| EVAC-10 | M    | Statystyka ewakuacji  | Raport rozróżnia ochronę, transport i wywóz.                                  |

## INF · etap 03

Kod bazowy: `src/infection/system.ts`. Źródła domeny: G1,P2,DESIGN. Zależności: POP-05.

| ID     | Stan | Funkcja                  | Kryterium akceptacji                                            |
| ------ | ---- | ------------------------ | --------------------------------------------------------------- |
| INF-01 | D    | Podstawowe zakażenie     | Kontakt i RNG dają powtarzalny wynik.                           |
| INF-02 | P    | Miejsca wybuchu epidemii | Scenariusz określa dozwolone punkty zamiast losowania wszędzie. |
| INF-03 | M    | Wzrost siły zombie       | Krzywa rozwoju jawna i niezależna od FPS.                       |
| INF-04 | M    | Rejestr wariantów        | Każdy wariant ma unikalny profil ruchu i odporności.            |
| INF-05 | M    | Opancerzony              | Odporność zmienia wynik trafienia według konfiguracji.          |
| INF-06 | M    | Wybuchowy                | Fikcyjny efekt obszarowy stosuje reguły frakcji.                |
| INF-07 | M    | Pływający                | Profil wybiera osiągalne wejście do wody i wyjście.             |
| INF-08 | M    | Skupiska mutacji         | Próg i czas generowania wariantu są deterministyczne.           |
| INF-09 | M    | Fale                     | Zaplanowany dopływ encji zachowuje bilans.                      |
| INF-10 | M    | Cele hord                | Brak cywilów w zasięgu nie prowadzi do bezcelowego utknięcia.   |
| INF-11 | M    | Odizolowani przeciwnicy  | Scenariusz kończy się zgodnie z jawną regułą, bez softlocka.    |

## MIL · etap 04

Kod bazowy: `src/combat/system.ts`. Źródła domeny: G1,P2,DESIGN. Zależności: BLD-06,CORE-10.

| ID     | Stan | Funkcja              | Kryterium akceptacji                                       |
| ------ | ---- | -------------------- | ---------------------------------------------------------- |
| MIL-01 | P    | Posterunek           | Jednostka ma ID, właściciela, zdrowie i broń.              |
| MIL-02 | M    | Garnizon             | Stanowisko wykorzystuje budynek i widoczność.              |
| MIL-03 | M    | Snajper              | Profil różni się zasięgiem i cyklem ataku.                 |
| MIL-04 | M    | Wieżyczka            | Profil różni się szybkostrzelnością i amunicją.            |
| MIL-05 | M    | Moździerz            | Fikcyjny pocisk pośredni ma czas dotarcia i obszar efektu. |
| MIL-06 | M    | Warianty gaz i ogień | Efekty statusowe mają czas trwania.                        |
| MIL-07 | M    | Ciężka artyleria     | Osobne dane uzbrojenia i kosztu.                           |
| MIL-08 | M    | Okręt                | Dostępny wyłącznie na odpowiedniej powierzchni wodnej.     |
| MIL-09 | M    | Pułapki              | Jednorazowy obiekt ma stan uzbrojony/zużyty.               |
| MIL-10 | M    | Rozkazy mobilne      | Ruch, zatrzymanie i cel działają przez komendy.            |
| MIL-11 | M    | Ulepszenia           | Koszt i efekt pochodzą z rejestru definicji.               |
| MIL-12 | M    | Statystyki jednostki | Trafienia i eliminacje nie są podwójnie liczone.           |

## COM · etap 04

Kod bazowy: `src/simulation/surface-movement.ts`. Źródła domeny: G1,P2,P3,DESIGN. Zależności: MIL-01.

| ID     | Stan | Funkcja          | Kryterium akceptacji                                         |
| ------ | ---- | ---------------- | ------------------------------------------------------------ |
| COM-01 | D    | Widoczność       | Budynek blokuje bezpośredni atak.                            |
| COM-02 | P    | Wybór celu       | Priorytety mają deterministyczne rozstrzygnięcie remisu.     |
| COM-03 | M    | Profil broni     | Zasięg, obrażenia i czasy mają jawne jednostki.              |
| COM-04 | M    | Pociski gry      | Opóźniony efekt rozlicza trafienie po czasie symulacji.      |
| COM-05 | M    | Obszar efektu    | Każdy cel rozliczany maksymalnie raz.                        |
| COM-06 | M    | Ochrona frakcji  | Tryb trudności wyznacza zasady obrażeń sojuszniczych.        |
| COM-07 | M    | Cel przy strefie | Automatyczny atak nie wybiera niedozwolonego obszaru.        |
| COM-08 | M    | Magazynek        | Pusta broń nie strzela.                                      |
| COM-09 | M    | Przeładowanie    | Czas do gotowości pokazany w HUD.                            |
| COM-10 | M    | Zaopatrzenie     | Aktywna ochrona i źródło zapasów wpływają na dostępność.     |
| COM-11 | M    | Premie           | Modyfikatory nie kumulują się przypadkowo.                   |
| COM-12 | M    | Zdarzenia walki  | Grafika i dźwięk odczytują zdarzenia, nie zmieniają obrażeń. |

## CTRL · etap 05

Kod bazowy: `src/simulation/commands.ts`. Źródła domeny: P1,P2,G1,DESIGN. Zależności: MIL-10,EVAC-09.

| ID      | Stan | Funkcja               | Kryterium akceptacji                                       |
| ------- | ---- | --------------------- | ---------------------------------------------------------- |
| CTRL-01 | M    | Punkty wsparcia       | Koszt pobierany tylko po poprawnym rozkazie.               |
| CTRL-02 | M    | Limit użyć            | Zużyta zdolność jest niedostępna.                          |
| CTRL-03 | M    | Odnowienie            | Czas odnowienia zależy od ticków.                          |
| CTRL-04 | M    | Wezwanie policji      | Tworzy rzeczywiste mobilne encje.                          |
| CTRL-05 | M    | Wsparcie lądowe       | Jednostka otrzymuje cel i profil nawigacji.                |
| CTRL-06 | M    | Transport ewakuacyjny | Pojazd ma pojemność i listę pasażerów.                     |
| CTRL-07 | M    | Pełny autobus         | Wybiera osiągalną drogą strefę, nie odległość euklidesową. |
| CTRL-08 | M    | Pusty przystanek      | Pojazd nie czeka bez końca.                                |
| CTRL-09 | M    | Lotnictwo             | Profil lotu niezależny od dróg.                            |
| CTRL-10 | M    | Medevac               | Odlatuje po zapełnieniu lub upływie limitu oczekiwania.    |
| CTRL-11 | M    | Zrzut wsparcia        | Zapowiedź i wykonanie mają wspólny czas.                   |
| CTRL-12 | M    | Mobilizacja           | Konwersja populacji zachowuje bilans.                      |
| CTRL-13 | M    | Rally                 | Premia wsparcia nie zmienia przypadkowo obrony planowanej. |

## DMG · etap 05

Kod bazowy: `src/world/surface.ts`. Źródła domeny: P1,P2,DESIGN. Zależności: COM-05,WORLD-10.

| ID     | Stan | Funkcja                | Kryterium akceptacji                                       |
| ------ | ---- | ---------------------- | ---------------------------------------------------------- |
| DMG-01 | P    | Zniszczenie barykady   | Usunięcie zmienia nawigację.                               |
| DMG-02 | M    | Stan budynku           | Uszkodzenie ma skutek operacyjny.                          |
| DMG-03 | M    | Ruina                  | Grafika i kolizja wynikają z tego samego stanu.            |
| DMG-04 | M    | Uszkodzenie mostu      | Zmiana przejezdności unieważnia trasy.                     |
| DMG-05 | M    | Jednostki na moście    | Upadek przejścia rozlicza los jednostek deterministycznie. |
| DMG-06 | M    | Pożar                  | Obszar i czas trwania są zapisane.                         |
| DMG-07 | M    | Łańcuch zdarzeń        | Jedno zniszczenie nie rozlicza się wielokrotnie.           |
| DMG-08 | M    | Naprawa infrastruktury | Przywrócenie przejścia odświeża graf.                      |

## UI · etap 01

Kod bazowy: `src/app/main.ts`. Źródła domeny: P1,P2,P3,DESIGN. Zależności: CORE-10.

| ID    | Stan | Funkcja                     | Kryterium akceptacji                                  |
| ----- | ---- | --------------------------- | ----------------------------------------------------- |
| UI-01 | P    | Tryby narzędzi              | W danej chwili aktywne tylko jedno narzędzie.         |
| UI-02 | M    | Kategorie przygotowania     | Zakładki obrona, strefy, budynki, ewakuacja.          |
| UI-03 | M    | Kategorie epidemii          | Zakładki dowodzenie, wsparcie i inspekcja.            |
| UI-04 | P    | Inspektor kontekstowy       | Pokazuje aktualne parametry wybranego obiektu.        |
| UI-05 | D    | Przesuwanie konstrukcji     | Zmiana położenia zachowuje ID i rozlicza różnicę.     |
| UI-06 | D    | Cofnij i ponów              | Stan ekonomii i geometrii wraca dokładnie.            |
| UI-07 | D    | Refund All                  | Przywraca plan bez podwójnego zwrotu.                 |
| UI-08 | P    | Podgląd kosztu              | Podgląd i zatwierdzenie używają tej samej walidacji.  |
| UI-09 | M    | Zaznaczanie grupy           | Akcje działają wyłącznie na uprawnionych obiektach.   |
| UI-10 | M    | Skok kamery ze statystyk    | Wybrany wiersz prowadzi do istniejącej jednostki.     |
| UI-11 | M    | Skróty konfigurowalne       | Konflikt skrótów jest zgłaszany.                      |
| UI-12 | D    | Powiększenie dotykowe       | Gest nie stawia konstrukcji.                          |
| UI-13 | M    | Obrót kamery                | Kliknięcie po obrocie zachowuje współrzędne.          |
| UI-14 | P    | Responsywność               | Wszystkie narzędzia osiągalne przy 390×844 i 844×390. |
| UI-15 | M    | Samouczek kontekstowy       | Brak bramy wywołuje wskazówkę.                        |
| UI-16 | M    | Automatyczna pauza startowa | Opcja nie zmienia stanu symulacji.                    |
| UI-17 | D    | Powtórzenie z planem        | Ponowny start odtwarza zatwierdzony plan.             |

## PROG · etap 06

Kod bazowy: `src/scenario/config.ts`. Źródła domeny: S,P2,P3,DESIGN. Zależności: POP-10,CTRL-01.

| ID      | Stan | Funkcja             | Kryterium akceptacji                                  |
| ------- | ---- | ------------------- | ----------------------------------------------------- |
| PROG-01 | P    | Warunki zakończenia | Wynik rozróżnia zwycięstwo, porażkę i timeout.        |
| PROG-02 | M    | Etapy               | Każdy etap ma jawny obszar, budżet, populację i cele. |
| PROG-03 | M    | Loadout             | Wyposażenie i skróty są walidowane.                   |
| PROG-04 | M    | Odblokowania        | Nagroda jest zapisywana dokładnie raz.                |
| PROG-05 | M    | Odznaki             | Progi wyniku wynikają z konfiguracji.                 |
| PROG-06 | M    | Trudność            | Zestaw reguł jest wersjonowany.                       |
| PROG-07 | M    | Sandbox             | Tryb nie przyznaje standardowych nagród.              |
| PROG-08 | M    | Codzienne wyzwanie  | Data i seed dają identyczny scenariusz.               |
| PROG-09 | M    | Kampania Polska     | Przejście etapu zachowuje stan progresji.             |
| PROG-10 | M    | Raport końcowy      | Przyczyny porażki i bilans populacji są czytelne.     |
| PROG-11 | M    | Reset progresji     | Potwierdzenie opisuje dokładnie usuwane dane.         |

## EDIT · etap 07

Kod bazowy: `src/maps/queries.ts`. Źródła domeny: S,P3,DESIGN. Zależności: WORLD-12,PROG-02.

| ID      | Stan | Funkcja              | Kryterium akceptacji                             |
| ------- | ---- | -------------------- | ------------------------------------------------ |
| EDIT-01 | M    | Edytor scenariuszy   | Zapis i odczyt zachowują identyczny świat.       |
| EDIT-02 | M    | Obszar aktywny       | Etap nie obejmuje niezaładowanych obszarów.      |
| EDIT-03 | M    | Edycja obrysów       | Walidacja odrzuca błędne wielokąty.              |
| EDIT-04 | M    | Przekształcenia      | Obrót i skala aktualizują kolizje.               |
| EDIT-05 | M    | Strefa bez populacji | Generator nie umieszcza tam mieszkańców.         |
| EDIT-06 | M    | Strefa bez infekcji  | Początkowy wybuch respektuje ograniczenie.       |
| EDIT-07 | M    | Fale brzegowe        | Kierunek, czas i liczba pochodzą ze scenariusza. |
| EDIT-08 | M    | Eksport/import       | Format ma wersję i licencję źródła.              |
| EDIT-09 | M    | Biblioteka map       | Filtrowanie i usuwanie działają offline.         |

## NET · etap 08

Kod bazowy: `src/simulation/commands.ts`. Źródła domeny: S,P2,P3,DESIGN. Zależności: CORE-08,PROG-02.

| ID     | Stan | Funkcja              | Kryterium akceptacji                                      |
| ------ | ---- | -------------------- | --------------------------------------------------------- |
| NET-01 | P    | Własność obiektów    | Komendy obcego gracza są odrzucane.                       |
| NET-02 | M    | Serwer autorytatywny | Klient nie ustala sam wyniku walki.                       |
| NET-03 | M    | Lobby                | Obaj gracze muszą zaakceptować wersję i mapę.             |
| NET-04 | M    | Gotowość             | Zmiana planu unieważnia gotowość, gdy wymaga tego reguła. |
| NET-05 | M    | Budżet gracza        | Zmiana premii obciąża właściwego właściciela.             |
| NET-06 | M    | Synchronizacja       | Rozbieżność checksum prowadzi do naprawy stanu.           |
| NET-07 | M    | Ponowne połączenie   | Gracz odzyskuje swoją własność i komendy.                 |
| NET-08 | M    | Wspólny zapis        | Wczytanie nie przekazuje wszystkich jednostek hostowi.    |

## QA · etap 01

Kod bazowy: `docs/BENCHMARKS.md`. Źródła domeny: DESIGN. Zależności: CORE-05.

| ID    | Stan | Funkcja                   | Kryterium akceptacji                                         |
| ----- | ---- | ------------------------- | ------------------------------------------------------------ |
| QA-01 | D    | Testy headless            | Aktualny zestaw przechodzi npm test.                         |
| QA-02 | D    | Smoke przeglądarkowy      | Desktop i telefon przechodzą scenariusz testowy.             |
| QA-03 | P    | Benchmark geometrii       | Raportuje p50/p95/p99 na rzeczywistych mapach.               |
| QA-04 | M    | Długa epidemia            | Benchmark obejmuje co najmniej pełny scenariusz.             |
| QA-05 | M    | Worker symulacji          | Włączenie nie zmienia checksum; tylko po pomiarach.          |
| QA-06 | M    | Budżet renderowania       | FPS i TPS raportowane osobno.                                |
| QA-07 | M    | Testy macierzy interakcji | Każda reguła krytyczna posiada fixture.                      |
| QA-08 | M    | Testy wizualne            | Zrzuty i regresje przy pięciu rozdzielczościach.             |
| QA-09 | M    | Dźwięk                    | Ustawienia i pauza nie pozostawiają aktywnych dźwięków.      |
| QA-10 | M    | Test oryginału            | Obserwacje z legalnej kopii mają wersję, scenariusz i dowód. |
| QA-11 | M    | Release gate              | Brak krytycznych regresji, migracja i rollback opisane.      |
