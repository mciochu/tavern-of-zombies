# TAVERN OF ZOMBIES — wielki audyt i kompletna specyfikacja kierunku rozwoju

**Wersja dokumentu: 1.0 · 8 grudnia 2026 · baza kodu: fb51b0831091cbf6e12043f6a1cd13da608f8e0d (gra 0.5.0).**

Dokument nadrzędny dla dalszych decyzji projektowych. Cel: stworzyć własną, przemyślaną grę o opanowywaniu fikcyjnej epidemii, która przewyższa Zombies Aren't Real jakością decyzji, czytelnością, zachowaniem tłumu, znaczeniem rzeczywistych miejscowości i wygodą użytkowania. Nie oznacza to kopiowania gry ani obietnicy, że każda propozycja będzie lepsza bez testów.

## 0. Jak czytać i utrzymywać ten dokument

- **KOD** — fakt ustalony z konkretnej wersji naszego repozytorium.
- **REPRO** — zaobserwowany wynik wykonanego eksperymentu na naszym silniku.
- **RYZYKO** — hipoteza z analizy kodu, wymaga testu przed uznaniem za defekt.
- **REF** — informacja o oryginale z publicznego źródła, ze wskazaną wersją i poziomem dowodu.
- **PROJEKT** — proponowana reguła własnej gry. Wszystkie rozdziały projektowe, liczby i parametry poniżej są propozycją, nie odkrytymi parametrami oryginału.
- **CEL** — mierzalny próg do sprawdzenia, nie osiągnięty wynik.
- **ODROCZONE** — opcjonalne rozszerzenie, nie blokuje pierwszego kompletnego wydania.

Rejestr [BACKLOG.md](BACKLOG.md) zawiera 203 dotychczasowe wymagania. Nie zmieniaj ich ID ani nie oznaczaj jako wykonanych na podstawie tego dokumentu. [FIRST-SLICE.md](FIRST-SLICE.md) opisuje pierwszy wycinek. Ten audyt rozszerza ich szczegóły. [AUDIT-CHECKS.md](AUDIT-CHECKS.md) to dodatkowy katalog prób akceptacyjnych, a nie licznik gotowych funkcji. W razie konfliktu wymagana jest jawna decyzja projektowa i aktualizacja obu dokumentów. W szczególności nie wolno wyprowadzać procentu ukończenia z liczby wierszy.

## 1. Diagnoza projektu: dlaczego gra jeszcze nie jest grą

KOD: działająca sesja headless, mapy wektorowe, podstawowe zachowanie cywilów i zombie, pięć konstrukcji, jedna brama na strefę, podstawowe efekty, zapis lokalny oraz narzędzia kamery. Jest to techniczny prototyp rozgrywki, nie pełna produkcja.

Brakuje wyraźnego cyklu decyzji: rozpoznaj sytuację → przygotuj cel → wyceń plan → zobacz konsekwencję → zareaguj → dowiedz się, dlaczego operacja się powiodła lub nie. Nawet doskonała grafika nie naprawi nieprzewidywalnego AI, a więcej jednostek nie rozwiąże braku logistyki.

### Priorytety produktu

1. **Czytelna przyczyna i skutek.** Każda porażka musi być zrozumiała. Każdy bonus i koszt musi mieć źródło, a każde zablokowane narzędzie powód.
2. **Ludzie są najważniejszym zasobem.** Chronienie i transport mają różne znaczenie; osoby nie znikają w bezpiecznym wielokącie.
3. **Mapa jest mechaniką.** Układ ulic, zabudowa, przepustowość mostu, wejścia i rozmieszczenie instytucji tworzą różne problemy, bez sztucznego generowania tego samego miasta.
4. **Przygotowanie i aktywne dowodzenie są równie ważne.** Nie może wygrywać wyłącznie pierwszy klik ani samo przyspieszenie czasu.
5. **Konsekwentne reguły zamiast wyjątków.** Ten sam stan domenowy steruje AI, kolizją, UI, zapisem i statystyką.
6. **Przystępność bez spłycania.** Proste pierwsze pięć minut, zaawansowane narzędzia odkrywane kontekstowo.
7. **Wydajność ma znaczenie dla grywalności.** Klatki i kroki symulacji mierzymy oddzielnie. Brak płynności nie jest metodą zwiększania trudności.

Antycele: żadnego bezmyślnego kopiowania wszystkich wartości z oryginału, nieograniczonego mnożenia przycisków, obowiązkowego mikrozarządzania setkami osób, niejawnego oszukiwania AI, atrap jednostek, płatnych przewag, nieuzasadnionych nowych walut ani mechanik pozbawionych celu strategicznego.

## 2. Baza wiedzy o grze referencyjnej

Stan badania: publiczne wydanie 0.45.1 z 30 listopada 2026 jest ostatnią potwierdzoną tutaj dużą aktualizacją. Nie twierdzimy, że nie istnieje późniejszy hotfix. Brak legalnego uruchomienia gry przez autora tego audytu, kodu źródłowego i niezależnej analizy wszystkich filmów klatka po klatce. Dokładne wewnętrzne reguły nie są znane.

- REF-S (producent): [Steam](https://store.steampowered.com/app/5185890/Zombies_Arent_Real/), premiera Early Access 13 listopada 2026. Strategiczna obrona cywilów w rzeczywistych miastach, przygotowanie sił, zdolności, współpraca, edytor, Workshop i rankingi.
- REF-P1 (przedruk aktualizacji producenta): [0.43.1, 16 listopada](https://steamdb.info/patchnotes/26692741/). Usprawnienia ruchu ludności i transportu, koszt korytarza związany z powierzchnią, przypadki niedostępnych zombie, własność bram, transfer map i ustawienia.
- REF-P2 (przedruk aktualizacji producenta): [0.44.0, 23 listopada](https://steamdb.info/patchnotes/26799228/). Zależności bonusów, panika, zmiany ochrony przed obrażeniami zależne od trybu, poprawki pływania, transportu, cen i zapisów współpracy.
- REF-P3 (producent / przedruk): [0.45.1, 30 listopada](https://steamdb.info/patchnotes/26920962/), [Steam News](https://store.steampowered.com/news/app/5185890/view/701034303005395603). Zmiany edytora, poziomów trudności, celowania, rozliczeń partnerów, ustawień i wczytywania wyposażenia.
- REF-G1 (przewodnik, dowód pomocniczy): [jednostki i budynki](https://playtested.guide/zombies-arent-real/guides/units-and-buildings/).
- REF-G2 (przewodnik, dowód pomocniczy): [strefy, korytarze i cywile](https://playtested.guide/zombies-arent-real/guides/safe-zones-and-civilians/). Informacje o dokładnym pokryciu budynku strefą i uzupełnianiu amunicji traktować jako hipotezy do testu, jeśli nie mają potwierdzenia producenta.
- REF-C (opinie, nie specyfikacja): [dyskusja o strategiach](https://www.reddit.com/r/ZombiesArentReal/comments/1yefyao/best_current_strategies/) i [problemy transportu](https://www.reddit.com/r/ZombiesArentReal/comments/1yeirnc/security_buses_and_medivac_being_terrible_at/). To sygnały do zbadania, nie reprezentatywna opinia wszystkich graczy.

### Czego nauczyć się z aktualizacji

Najważniejsze lekcje to zachowania na granicy systemów: zmiana właściciela nie może pomylić kosztów, przełamanie jednej strefy nie może odebrać wartości innej, cel niedostępny przez rzekę nie może spowodować porzucenia pasażerów, zmiana wyposażenia nie może zniszczyć zapisanego planu. Nasza przewaga ma wynikać z konsekwentnego rozwiązania tych klas problemów, a nie z mechanicznego powtórzenia changelogów.

### Plan badań porównawczych

W legalnej kopii oryginału przygotować osobne sesje: mała mapa, miasto z wodą, dwa koncentryczne obwody, obszar z kilkoma wejściami, budynek przecinający granicę, scenariusz przeładowania, transport z pełnym i pustym ładunkiem, pełna kampania, kooperacja. Dla każdej próby zapisać numer wersji, tryb, seed jeśli dostępny, stan wejściowy, kolejność kliknięć, stan wyjściowy, zrzut lub znacznik czasu. Nie rozpakowywać ani nie kopiować zasobów. Brak obserwacji oznacza NIEZNANE, nie automatycznie BRAK.

## 3. Audyt techniczny aktualnego repozytorium

Źródła kodu: [src](../../src), [test](../../test), [architektura](../ARCHITECTURE.md), [obrona](../DEFENSE.md), [benchmarki](../BENCHMARKS.md), [grafika](../VISUAL.md). Oceniono kluczowe ścieżki, nie każdy wiersz i nie każdy scenariusz.

### AUD-F01 — strefa duch (P0, REPRO; ZONE-11, UI-07)

Na mapie wektorowej utworzenie wielokąta, a następnie usunięcie wszystkich jego segmentów daje zero konstrukcji i nadal jedną strefę w rejestrze. Ponowna budowa w tym samym miejscu kończy się błędem nakładania. Kod: src/defense/construction.ts (removeSurface, destroyWall) i src/defense/zones.ts (planFortification). Eksperyment wykonany 8 grudnia w kopii repozytorium: wielokąt [[10,10],[14,10],[14,14],[10,14]], pięć osób, seed 1, 24 segmenty. Po usunięciu: objects=0, zones=1, status=breached. Oczekiwane: usunięcie planu usuwa cały jego stan, zwraca prawidłowe środki i zwalnia obszar. W trakcie walki zachowuje się ruinę, ale musi istnieć jawna operacja odbudowy lub likwidacji. Test po naprawie: ponowna budowa dokładnie tego obrysu działa i nie duplikuje kosztu.

### AUD-F02 — niespójny snapshot (P0, REPRO; CORE-07/08)

Eksperyment: w poprawnym snapshot v1 dodano dwa identyczne obiekty wall z point=[10.5,10.5], i=1010, base=0, hp=35 na mapie wektorowej 100×100. GameSession.load przyjął oba. Kod: src/simulation/snapshot.ts, zbiór occupied używany tylko przy obiektach bez point. Oczekiwane: odrzucić duplikat/nielegalną kolizję przy zachowaniu celowych nakładających się segmentów jednego legalnego obwodu. Zdefiniować dopuszczalne kombinacje, nie tylko odrzucać wszystkie nachodzące koła. Import nie może częściowo nadpisać sesji.

### AUD-F03 — nieodwracalne uratowanie (P0, KOD; POP-08/09, ZONE-10)

src/simulation/surface-movement.ts ustawia saved osobom w zabezpieczonym poligonie, zwiększa licznik; GameSession.step usuwa zakończone encje. To uniemożliwia późniejszą utratę chronionej populacji. Przebudować semantykę stanu; nie odejmować wcześniej uratowanych ze statystyk bez modelu osoby. Stare saved nie mają pozycji i indywidualnych ID — migracja zachowuje je jako historycznie ewakuowane, nie wymyśla danych.

### AUD-F04 — podwójna implementacja reguł (P0, KOD; CORE-05/06)

src/simulation/systems.ts deleguje rzeczywisty świat do SurfaceMovement, podczas gdy demo korzysta z osobnych updateCivilian/updateZombie/combat. Demo może przenosić osoby na sąsiednią kratkę podczas stawiania muru, wektor odrzuca budowę. Inne różnice dotyczą kosztów ruchu, przepływu i kontaktu. Zastąpić to wspólnymi regułami z adapterem zapytań przestrzennych; idealnie demo to prawdziwy syntetyczny świat wektorowy, z migracją dawnych zapisów. Nie usuwać starej ścieżki przed uzyskaniem testów równoważności.

### AUD-F05 — nieświeże zagrożenie (P0, RYZYKO; ZONE-09, INT-17)

SurfaceMovement wylicza zoneTargets przed ruchem, odświeża przy zmianie terrainRevision, która nie obejmuje każdej infekcji i wejścia zombie. Rozstrzygnięcie ochrony może użyć stanu z początku kroku. Wykonać fixture kolejności encji, gdzie zombie wchodzi/zakaża tuż przed oceną cywila. Rozwiązanie: rozdzielone fazy decyzji, ruchu, kontaktów i klasyfikacji ochrony, ewentualnie jawna rewizja zagrożenia. Nie maskować problemu tylko zmianą koloru strefy.

### AUD-F06 — rozdzielczość nawigacji (P0, KOD/RYZYKO; WORLD-10, CIV-05)

src/navigation/surface-routes.ts ogranicza rozdzielczość globalnego pola do 210×210. Na mapie 10 km krok węzłów wynosi około 47,6 m, a rzeczywista szczelina bramy kilka metrów. To nie jest gwarancja dostępności. Lokalny test przejścia istnieje, lecz nie gwarantuje dojścia do niego z dalszej części mapy. Potrzeba portali lokalnych, składowych spójności i testów na wielu skalach. Nie zastępować dokładnej geometrii pogrubieniem dróg.

### AUD-F07 — koszty obliczeń (P0, KOD; QA-03/04)

Wektorowe pola są tworzone w każdym kroku, także z celów wszystkich cywilów; każde pole alokuje tablice i kolejki. Przy 5000 osobach historyczny krótki pomiar otwartej strefy wyniósł 116,27 ms przy budżecie 125 ms. Nie jest to dowód długiej stabilności. Przeprofilować punkty źródłowe, odświeżać pola według rewizji celów i deterministycznego harmonogramu, użyć buforów wielokrotnego użytku. Dodać p95/p99, pamięć, skoki po otwarciu bramy oraz testy 10 km.

### AUD-F08 — brak stabilnych ID obrony (P0, KOD; CORE-10)

Defense posiada kind, i, opcjonalne point, owner i HP, nie posiada własnego ID. findAt wybiera według odległości i kolejności. Edycja, logistyka, przypisania budynków, statystyki i współpraca wymagają stabilnego DefenseId. Polecenia oparte o punkt są adapterem UI, polecenia domenowe używają ID i oczekiwanej wersji stanu.

### AUD-F09 — pomieszany czas (P0, RYZYKO; CORE-06)

BEHAVIOR zawiera panicTicks i moveEvery, uzbrojenie rate, zaś prędkość wektorowa jest mnożona przez tickMs. Zmiana kroku może zmienić częstość infekcji i efektywność ognia. Zdefiniować jednostki metry/sekundę, sekundy, zdarzenia na sekundę; kwantyzować czasy jawnie. Test 125 i 250 ms nie wymaga identycznego stanu każdego kontaktu, lecz porównywalnych właściwości w kontrolowanych fixture.

### AUD-F10 — wynik i populacja (P0, KOD/RYZYKO; PROG-01, POP-10)

GameSession ma contained/lost/timeout; warunek lost sprawdza c.civil=0 i saved=0. Rozdzielić brak osób do ochrony, izolację przeciwników, timeout i zwycięstwo. Nie oceniać ocalenia wyłącznie na podstawie eliminacji zombie. Sprawdzić scenariusz bez aktywnych cywilów, ale z uratowanymi oraz z odizolowanym zakażonym.

### AUD-F11 — walidacja i zasoby (P1, KOD/RYZYKO; CORE-07, QA-11)

Snapshot ma wersję 1 i walidację wielu pól, ale należy rozszerzyć sprawdzanie grafu referencji, limitów bajtów, liczby wielokątów, historii, sum kontrolnych i operacji migracji. save-store.ts utrzymuje jeden zapis current, fallback localStorage. Dodać backup przed migracją, kilka slotów, limit i błąd quota, eksport pliku, atomowe importowanie. Checksum FNV używać do diagnostyki, nie bezpieczeństwa ani antycheatu.

### AUD-F12 — koszt i interfejs (P1, KOD; UI-01/02/03/06/08)

Przyciski narzędzi są dopisywane w index.html i main.ts; bool wyników komend utrudnia podanie powodu. Stworzyć rejestr narzędzi i typed CommandResult. Zwracać kod błędu, tekst lokalizowany, koszt i kontekst, bez modyfikowania stanu po odrzuceniu. Podgląd i właściwa komenda korzystają z jednej czystej funkcji walidacji.

### AUD-F13 — budynki i funkcje (P1, KOD; BLD-03/09)

src/world/buildings.ts rozpoznaje zastosowania, src/ui/building-panel.ts pokazuje typ i nazwę. Brak stanu runtime budynku, pojemności, wejść, przydziału ludzi i aktywnych funkcji. Nie dodawać bonusów bez trwałego ID, modelu pokrycia strefą i systemu zależności.

### AUD-F14 — zakres geograficzny i dane (P1, KOD; WORLD-06/08/12)

Overpass jest zależnością zewnętrzną. Wyszukiwanie i pobieranie prostokąta nie stanowią dowodu dokładnej granicy państwa ani kompletności małych miejscowości. Brak danych nie jest brakiem zabudowy. Wprowadzić status pokrycia, identyfikatory źródłowe, PRNG/SIMC, wersje map, offline i licencję. Nie deklarować kompletnej Polski przed walidacją.

### AUD-F15 — brak realnego trybu sieciowego (P2, KOD; NET-01/02)

dispatch odrzuca gracza innego niż LOCAL_PLAYER. Pole owner nie czyni multiplayera gotowym. Zachować pojedynczą sesję, a uprawnienia rozdzielić od UI. Współpraca dopiero po stabilizacji jednoosobowej pętli.

### AUD-F16 — architektura testów (P1, KOD; QA-07/08)

Istnieją 51 testów i Playwright, ale testy nie pokrywają pełnego zestawu 203 wymagań. Poprzedni verify na kopii bazowej zakończył się pomyślnie. Wymagać dowodu z testu konkretnego zadania, także negatywnego i zapisu. Nie zmieniać oczekiwań testu wyłącznie po to, by przeszedł. Każdy potwierdzony defekt otrzymuje fixture przed naprawą.

## 4. Docelowy kontrakt silnika

Nie tworzyć pustej hierarchii katalogów. Obecne moduły stopniowo rozdzielać według odpowiedzialności. TypeScript strict, Node.js, Canvas 2D i obecny proces budowania pozostają. ECS/SoA, WebGL, Wasm lub Rust tylko dla zmierzonego problemu.

Model logiczny: GameSession -> WorldState + EntityStores + ScenarioRules + CommandProcessor + Systems + EventLog. Rendering dostaje ReadModel, UI wysyła intencje, adapter sieciowy w przyszłości wysyła polecenia. Assety, zegar wall-clock, zapytania mapowe, lokalne zapisy są poza rdzeniem.

### Identyfikatory

PersonId, BuildingId, DefenseId, ZoneId, GateId, VehicleId, WeaponId, ScenarioId, PlayerId. ID nie jest indeksem tablicy ani współrzędną. OSM BuildingId ma typ elementu (way/relation) i źródłowe ID; obiekty edytora własną przestrzeń nazw. ID sesji i przyrostowy licznik zapisywać; usunięte ID nie wraca w tej samej sesji. Zmiana pozycji obiektu nie zmienia ID. Powiązania przechowują ID, nie żywą referencję do obiektu z UI.

### Czas

Domyślny krok 125 ms (8 TPS) pozostaje do benchmarków. Systemy rozliczają w tickach lub stałych jednostkach czasu przeliczanych z sekund. Nie używać Date.now ani Math.random w regułach domeny. Rendering interpoluje, nie przesuwa encji. Prędkość x2/x4 nie zmienia wyniku przy tej samej liczbie kroków. Przy przeciążeniu ograniczyć nadrabianie i pokazać faktyczne TPS, a nie pomijać kroki bez jawnej reguły.

### Porządek faz kroku — propozycja

1. Zatwierdzenie komend przypisanych do danego ticku w stabilnej kolejności; odrzucenie bez zmian.
2. Aktualizacja zegarów i zasobów; zmiany topologii z wcześniejszych zdarzeń.
3. Budynki, integralność obwodów, dostępność funkcji, aktualizacja indeksów.
4. Percepcja i planowanie intencji; aktualizacje tras według deterministycznego harmonogramu.
5. Ruch wszystkich typów, kontrola przejść, aktualizacja indeksu.
6. Rozliczenie kontaktów, infekcji, efektów walki i uszkodzeń. Zdarzenia mają stabilną kolejność; remisy jawnie według ID.
7. Ponowna klasyfikacja stref po ruchu, infekcji i zniszczeniach.
8. Ewakuacja, przemiany, przeniesienie pasażerów, zliczenie populacji.
9. Wynik, zdarzenia, read model, diagnostyka i checkpoint.

Jeśli projekt przyjmie atak przed ruchem dla danej broni, ma to być jawna część reguły broni i testu, nie zależność od kolejności tablicy. W ramach kroku nie pozwalać na niekontrolowaną kaskadę kilku przemian jednej osoby. Interakcje wymagają deterministycznego resolvera.

### Kontrakt komendy i transakcji

Command: wersja, typ, playerId, sequence, targetTick, payload, opcjonalne expectedRevision. Wynik: accepted/rejected, reasonCode, actualCost, affectedIds, zdarzenia. Preview jest czysty; na zatwierdzeniu ponowna walidacja aktualnego stanu. Wspólna funkcja wyceny stosuje rabaty, zaokrągla raz i zapisuje pozycje księgi. Odrzucenie nie zużywa RNG, pieniędzy, ID ani czasu odnowienia. Przesunięcie, zwrot, zmiana wyposażenia i budowa grupy to transakcje, nie seria nieatomowych kliknięć.

## 5. Pętla rozgrywki i fazy

Docelowe fazy: MENU -> WYBÓR OPERACJI -> ŁADOWANIE -> ODPRAWA -> PLAN -> READY -> EPIDEMIA -> ROZLICZENIE -> RAPORT. Pauza to stan sterowania sesją, nie osobny rodzaj świata. Tryby szkoleniowy, standardowy, sandbox, kampania, kooperacja korzystają z tego samego rdzenia i wersjonowanych reguł.

Odprawa pokazuje skalę mapy, przewidywaną populację, dostępne instytucje, trudność, cele główne i opcjonalne, pieniądze, dostępne zdolności, ograniczenia infrastruktury. Zamiast fałszywej precyzji oznaczać nieznane wartości. Plan pozwala budować, cofać, przenosić i przypisywać funkcje. Ready sprawdza błędy (np. brak celów) oraz ostrzeżenia (np. brak zapasów). Ostrzeżenie nie zawsze blokuje start; gracz może świadomie podjąć ryzyko.

Epidemia: aktywne dowodzenie, zarządzanie wejściami, czasem i wsparciem. Dopuszczone akcje naprawcze mają jawne koszty i ograniczenia, nie pozwalają omijać zasad planowania. Raport końcowy jest niezmienny i zawiera seed, wersję, mapę, statystyki, wykres czasu, przyczyny utrat i skuteczność planu. Ponowienie tego samego planu może użyć tego samego seeda lub jawnie nowego. Gra nie ma obowiązku kończyć się śmiercią każdego zombie: jeżeli przeciwnicy są rzeczywiście odizolowani, reguła scenariusza musi wyjaśnić zakończenie.

## 6. Geografia Polski — świat jako dane, nie tło

Pipeline: wyszukanie miejscowości -> rozpoznanie identyfikatora -> obszar operacji -> pobranie danych -> walidacja -> deduplikacja -> projekcja -> normalizacja -> indeksowanie -> mapa -> raport jakości -> cache. Źródła: bieżące OSM, w przyszłości legalne ekstrakty, PRNG/TERYT SIMC do katalogu nazw. Dodatkowe źródła wprowadzać po potwierdzeniu licencji, kosztu, jakości i możliwości aktualizacji. Nie trzeba pobierać całej Polski naraz.

Rozdzielić bounds pobierania, aktywny wielokąt scenariusza i obszar kamery. Obiekt przecinający granicę jest przycinany lub indeksowany poprawnie, nie teleportuje ludzi. Każda warstwa ma informację o kompletności. Puste pole w danych nie oznacza zniszczonego miasta. Przy awarii API pozostawić aktualną grę, zaoferować cache i ponowienie; nie zastępować realnej mapy losową bez informacji.

Mapy: 300–600 m samouczek, 1–2 km standard wsi/miasteczka, 3–5 km scenariusz regionalny, 10 km tryb wymagający oddzielnej kwalifikacji wydajności. Te rozmiary to propozycja, nie sztywne limity. Utrzymać rozmiary już obsługiwane, nie gwarantować jakości ruchu na wszystkich.

### Profile świata

Wieś: rozproszona zabudowa, mało funkcji publicznych, wiele terenów otwartych. Miasteczko: rynek, dworce, szkoły i lokalna sieć dróg. Duże miasto: duże budynki, gęsta populacja, wielostrefowe zarządzanie. Wybrzeże: porty i woda. Dolina/rzeka: mosty, separacja obszarów. Scenariusz nie może być niewygrywalny z powodu braku szpitala czy komisariatu: dopuszczalne alternatywy to mobilne i tymczasowe punkty, wyraźnie oznaczone jako fikcyjne.

### Geometria

Budynki, otwory, multipoligony, powierzchnie drogowe, tory, bariery, cieki, mosty i tunele. Utrzymywać warstwy wysokości, aby skrzyżowanie bez połączenia nie generowało węzła. Drogi otrzymują szerokość rzeczywistą lub szacowaną, typ, nawierzchnię, kierunki i dostępność dla profili. Nie wyprowadzać realnych planów operacyjnych — to uproszczona fikcyjna symulacja. Powierzchnie nie mogą być modyfikowane tylko dlatego, że kamera oddala się. Dane źródłowe, geometria runtime i dekoracje mają oddzielne właścicielstwo.

## 7. Budynki — od metadanych do realnej funkcji

Runtime BuildingState: buildingId, immutableGeometryId, useKinds, entrances, estimatedCapacity, occupants, assignedFunctions, slots, HP, operationalState, coverage, owner, revisions. Funkcje są definiowane w rejestrze i mają koszt, warunki aktywacji, zasięg, priorytet, limity, stan zawieszenia, sposób odnowienia i tekst UI. Klasyfikacja geograficzna sugeruje funkcje, nie nadaje ich automatycznie wszystkim budynkom.

Pojemność na potrzeby gry szacować z powierzchni użytkowej i typu. Jeśli jest liczba kondygnacji, użyć jej z ograniczeniami; w przeciwnym razie oznaczyć estymację. Nie używać nazw właścicieli, danych osobowych ani rzeczywistych danych o mieszkańcach budynku. Przykładowa formuła projektowa: usableArea = footprint _ levels _ utilization; capacity = floor(usableArea / areaPerPerson), limit zależny od trybu. Wyliczona populacja jest fikcyjna. Rozdział proporcjonalny z metodą największej reszty i stabilnym ID zapewnia sumę zgodną ze scenariuszem.

Wejścia: tagowane wejście, jeśli dostępne i poprawne; w pozostałych przypadkach deterministyczne przybliżenie na dostępnej krawędzi. Wybierać po koszcie dojścia, sprawdzać widoczność i przechodniość ostatniego odcinka. Brak osiągalnego wejścia oznacza brak funkcji wymagającej dostępu, nie teleportację. Pojemność i przepustowość są osobnymi parametrami.

### Katalog funkcji (propozycje, nie implementacja)

- Dom/blok: źródło populacji, tymczasowe schronienie, stanowisko lekkiej obrony. Garaż nie może mieć tej samej gęstości mieszkańców co blok.
- Szkoła/hala: punkt zbiórki, większa pojemność, rozdzielone wejścia.
- Urząd: koordynacja, przydział zasobów i komunikaty.
- Remiza: obsługa jednostek ratunkowych i napraw w fikcyjnej rozgrywce.
- Szpital/przychodnia: pomoc, pojemność i kolejka; brak automatycznego leczenia zombie bez osobnej reguły scenariusza.
- Komisariat: mobilne wsparcie o ograniczonej dostępności.
- Magazyn: zasoby, transfery, limit. Zbrojownia jako przypisana funkcja, nie informacja o rzeczywistym wyposażeniu obiektu.
- Warsztat: naprawy konstrukcji i pojazdów w obrębie gry.
- Dworzec/pętla autobusowa: załadunek, czas odjazdu, osiągalne drogi.
- Wieża/obiekt łączności: premia zasięgu komunikatów lub jednostek według jawnej kategorii.
- Kościół/dom kultury: opcjonalny punkt zgromadzenia; nie przypisywać rzeczywistym osobom przekonań.
- Gospodarstwo: ograniczona infrastruktura, zasoby scenariusza; nie przekształcać automatycznie każdego budynku w dom.
- Port: dostępność transportu wodnego i stanowisk scenariuszowych.

### Pokrycie i bonusy

Obliczać część powierzchni wewnątrz strefy (z uwzględnieniem otworów), nie środek prostokąta. Proponowane reguły startowe: funkcja komunikacyjna wymaga pełnego pokrycia z tolerancją geometryczną; stanowisko może działać częściowo, jeśli jego konkretne stanowisko jest chronione; bonus zaopatrzenia wymaga aktywnej strefy i połączenia z zapasem. Progi konfigurowalne, w inspektorze podać powód. Zmiana granicy, zniszczenie budynku, utrata źródła, zmiana owner lub pojemności unieważniają wyłącznie zależne premie. Nie naliczać tego samego bonusu wielokrotnie przez zagnieżdżone strefy. Zasada łączenia: dla tej samej grupy najwyższy bonus, między grupami jawna formuła i limit.

## 8. Populacja i trwały model osoby

PersonId trwa od momentu generowania do końca operacji. Oddzielić stan zdrowia (healthy/infected/dead), miejsce (building/outside/zone/transport/evacuated) oraz rolę (civilian/responder). To usuwa niejednoznaczność stanu protected względem infected. W pierwszym wycinku dopuszczalny jest prostszy rozłączny enum z FIRST-SLICE, pod warunkiem testów przejść i migracji.

Bilans osób: początkowa populacja + jawne dopływy = żywi cywile + żywi ratownicy pochodzący z populacji + zakażeni + ewakuowani + zmarli. Przywołane zewnętrzne oddziały mają osobny ledger i nie zwiększają liczby mieszkańców. Osoba zakażona i później wyeliminowana nie może być liczona w dwóch aktualnych stanach; historia zdarzeń rozróżnia przypadki zakażenia i eliminacji.

Chronieni są nadal fizycznie obecni albo w ewidencji wnętrza. Po otwarciu bramy, utracie ściany, zniszczeniu budynku i pojawieniu się zombie status może się zmienić. Ewakuowani poza mapę są terminalni. Jeśli pozostaje stary licznik saved bez ID, przechować legacyEvacuatedCount i jawny znacznik migracji. Nie rekonstruować losowych osób, które już zniknęły.

Rozmieszczenie ludzi: domy, instytucje i ulice według profilu scenariusza. Przed epidemią opcjonalnie uproszczona aktywność. Początkowa infekcja konwertuje istniejące osoby, nie zwiększa liczby, chyba że scenariusz jawnie generuje falę z zewnątrz. Osoby w budynku nie przechodzą przez ściany; wychodzą przez osiągalne wejście w czasie. Zniszczenie budynku rozlicza mieszkańców dokładnie raz według fikcyjnych reguł trybu. Żadnych identyfikowalnych prawdziwych osób.

## 9. Inteligencja cywilów

Model intencji: typ, targetId lub punkt, źródło, koszt dotarcia, pewność bezpieczeństwa, priorytet, czas ważności, ostatni postęp i przyczyna rezygnacji. Stan percepcji obejmuje zauważone zagrożenie, a nie pełny wszechwiedzący stan mapy. W trybie standardowym można stosować uproszczenie globalnego pola zagrożenia dla czytelności, ale jawnie i symetrycznie.

Stany zachowania: przebywanie w budynku, spokojny ruch, ostrzeżenie, panika, podążanie do wejścia, oczekiwanie, ochrona, zmiana celu, załadunek, wyładunek, ucieczka z przełamanej strefy. Wewnętrzny stan jest obserwowalny w debug panelu.

Kolejność decyzji: bezpośrednia ucieczka przed zagrożeniem > osiągalna bezpieczna strefa > nadana intencja ewakuacyjna > punkt zbiórki > spokojna aktywność. Nie używać wyłącznie odległości w linii prostej: oceniać czas drogi, dostępność, zagęszczenie, ryzyko oraz wolne miejsce. Zmiana celu wymaga wyraźnej przewagi lub utraty poprzedniego celu; hysteresis zapobiega oscylacjom. Przy zablokowaniu wykrywać brak postępu i odświeżać trasę po określonym czasie symulacji, nie co klatkę.

Panika: wstępna reakcja na pojedyncze zagrożenie, pamięć przez konfigurowalne sekundy, wygasanie gdy bezpiecznie. Bieg może mieć koszt mniejszej zdolności do wyboru idealnej trasy. Nie kierować uciekającego do wejścia przez widoczne zagrożenie. Przed wejściem: kolejka, wolne miejsce, decyzja o alternatywie. Po wejściu: nie zawracać bez powodu, rozproszyć tłum po dostępnych miejscach, nie kumulować wszystkich na jednym punkcie.

Dodatkowe trudne przypadki: przecięcie dwóch korytarzy, utrata punktu docelowego, strefa po drugiej stronie rzeki, brama zamknięta podczas dojścia, ogień na najkrótszej drodze, cywil w ślepym zaułku, kolejka o zerowej przepustowości, brak jakiegokolwiek celu, wiele cywilów o identycznym położeniu w starym zapisie. Każdy wymaga jawnego fallbacku, nie teleportacji.

## 10. Nawigacja i tłum

Jedna biblioteka zapytań: isTraversable(point,profile), rayClear, pathCost, nearestReachable, reachableComponent, reservePortal, routeToTarget, invalidate(region,reason). Geometria jest źródłem prawdy, pomocnicza siatka nie może nadpisywać kolizji. Pieszy, zombie, pływający, pojazd kołowy, ciężki, powietrzny i wodny to profile tej samej infrastruktury.

Architektura preferowana: regionalne grafy sektorów, portale łączące spójne obszary, lokalne węzły na wejściach i bramach, wspólne pola kosztów, prosta lokalna reakcja. Nie tworzyć osobnego A\* dla każdej osoby każdego ticku. Dynamiczne przeszkody aktualizują sektor i połączone portale. Mapa 10 km nie może używać identycznego kroku lokalnego co 600 m przez globalny limit 210.

Koszt ruchu = czas + ryzyko + przewidywane zatłoczenie + opcjonalne preferencje profilu. Koszty są nieujemne, metrycznie spójne; po zmianie strefy odświeżyć tylko dane zależne. Na prostej drodze prędkość nie powinna zależeć od orientacji węzłów. Ruch ciągły sprawdza segment całej trajektorii i promień encji, a nie tylko punkt końcowy.

Tłum: lokalna separacja z limitem sąsiadów, łagodne podążanie, wąskie przejścia z przepustowością, ruch zgodny z intencją, stabilne rozstrzygnięcia pierwszeństwa. Współdzielone trasy nie oznaczają wspólnych pozycji. Nie wymuszać pełnej fizyki rigid body dla każdej osoby. Osoby mogą być agregowane wyłącznie w miejscach, gdzie nie tracimy znaczących indywidualnych stanów; agregacja musi zachować ID i możliwość deterministycznego rozpakowania. Odległość od kamery nie może zmieniać szans przeżycia.

## 11. Strefy bezpieczeństwa, bramy i fortyfikacje

Zone: id, owner, polygon, boundarySegments, sharedEdges, gateIds, containedBuildings, capacity, protectedPeople, threatStatus, integrity, activationRules. Nie utożsamiać stanu bramy ze stanem ściany. Statusy: projekt, aktywna kontrolowana, otwarta, zagrożona, naruszona, zakażona, odbudowywana, wyłączona. W UI pokazać jednocześnie HP obwodu, stan wejść i liczbę osób.

Pierwszy wycinek zachowuje ręczne bramy, lecz nie usuwa ludzi z sesji. Następny etap: kontrolowane wejście automatyczne z przepustowością, regułami bezpieczeństwa i kolejką; gracz może zamknąć lub otworzyć. Nie robić bramy magicznie przenikanej przez cywilów i nieprzenikalnej dla zombie bez jawnej mechaniki. Otwieranie ma czas, aktualny stan, docelowy stan, test zajętości i możliwość bezpiecznego anulowania. Utrata HP powoduje przerwanie obwodu. Brama zniszczona nie jest zwykłą otwartą bramą.

Edytor stref: wierzchołki, przesuwanie boków, dodawanie/usuwanie wierzchołków, koszt obwodu i powierzchni, snapping do prawidłowej geometrii, jawne przejścia. Walidacja wykrywa samoprzecięcia, zerową powierzchnię, wąskie korytarze, brak miejsca, nieosiągalne wejścia i konflikty z obiektami. Pokryte budynki są podświetlane. Zagnieżdżone strefy dozwolone po osobnym teście; częściowe nakładanie domyślnie odrzucane, chyba że formalnie wspierane. Wspólna ściana ma jedną fizyczną geometrię i jawne udziały kosztu/własności.

Budowanie linii: podgląd faktycznego odcinka, liczby elementów i łącznej ceny, obsługa łamanej, opcjonalne dołączanie do istniejącej ściany. Nie zostawiać szczelin na zakrętach. Budynek może być częścią obwodu wyłącznie jeśli jego geometria i stan rzeczywiście blokują odpowiedni profil. Uszkodzenia mają źródło, moment, HP i zdarzenie. Ruiny zostają w stanie runtime, lecz nie jako ukryte blokady budowy. Naprawa: zasób, czas, maksymalne HP, limit równoczesnych prac. Odbudowa zachowuje ID segmentu lub jawnie zastępuje nowym; test referencji.

## 12. Ewakuacja i kierowanie populacją

Korytarz = obszar wokół polilinii z szerokością, kierunkiem, źródłem, celem i warunkami aktywności. Nie jest niewidzialnym murem ani teleportem. Koszt zależy od długości i szerokości z jawnym zaokrągleniem; nie płaci się drugi raz za identyczny zatwierdzony obszar przez błąd nakładania. Przy zmianie szerokości podgląd kosztu aktualizuje się na żywo. Koniec korytarza musi mieć dostępny cel lub ostrzeżenie.

Punkt zbiórki przyciąga spokojne osoby w obszarze; nie powoduje natychmiastowej ewakuacji. Korytarz ma pierwszeństwo tylko w zdefiniowanej części wspólnej. Broadcast to funkcja budynku: strefa, zasilanie/warunek aktywacji, zasięg, najbliższa osiągalna brama, ograniczona przepustowość. Po wyłączeniu źródła osoba nie traci celu bez potrzeby, jeśli cel wciąż bezpieczny.

Punkt wywozu jest osobnym obiektem: pojemność na tick, harmonogram, kolejka i wyjście z mapy. Tylko rzeczywisty wywóz kończy stan osoby. Wskaźniki: liczba chronionych, w kolejce, zagrożonych, w transporcie, wywiezionych. Mapa pokazuje nieosiągalne cele i zatkane przejścia, lecz nie symuluje realnych planów ewakuacji miejscowości.

Transport: pojazd rezerwuje pasażerów przez ID, nie zabiera tej samej osoby co inny. Pełny wybiera osiągalny cel według drogi. Pusty punkt nie zatrzymuje go na zawsze. Jeżeli po drodze zmieni się stan przejścia, plan alternatywny lub bezpieczne zatrzymanie z komunikatem. Załadunek, przejazd, wyładunek, powrót, uszkodzenie i koniec misji są stanami, nie jednym opóźnionym licznikiem.

## 13. Infekcja i ewolucja zombie

Epidemia jest fikcyjną regułą gry, nie modelem realnej choroby. Wspólny resolver kontaktów uwzględnia odległość w świecie, przeszkodę, profil jednostki, czas i seed. Zakażenie osoby jest atomowe; jeden PersonId nie może zostać zakażony kilkakrotnie. Zdarzenie zawiera czas i źródło w grze, bez danych osobowych.

Standardowy zombie: wyszukuje osiągalną osobę, reaguje na grupę, potrafi znaleźć przejście. Gdy nie ma celu, korzysta z intencji hordy lub przechodzi w stan poszukiwania, a nie oscyluje między przeszkodami. Horda ma lokalne centrum, zagęszczenie i kierunek; to przyspiesza obliczenia bez sztucznego teleportowania.

Rejestr mutacji: podstawowy, odporny, szybki, pływający, fikcyjny wariant obszarowy, ciężki mutant (opcjonalny). Każdy wprowadza inną decyzję obronną i wyraźną identyfikację. Nie mnożyć wariantów różniących się wyłącznie HP. Pływanie ma przejścia ląd-woda-ląd, odpowiednią prędkość i test braku uwięzienia przy nabrzeżu. Mutacja nie może przenieść osoby do niedostępnego miejsca. Skupiska mutacji wykorzystują zagęszczenie, czas i jawny próg, nie losowy spawn bez zapowiedzi. Fale mają konfigurację i ostrzeżenie w HUD, pochodzą ze scenariusza, nie zmieniają się na podstawie FPS.

Zmienna siła epidemii: kontrolowana krzywa w czasie, telemetria aktualnej fazy, limity zależne od trybu. Nie ukrywać rosnącego HP wroga; UI ma pokazać zmianę. Zakażenie, aktywne zombie, liczba eliminacji i mutacje są rozdzielnymi statystykami.

## 14. Wojsko i jednostki ratunkowe — wspólny model encji

UnitDefinition: ID, rola, profil ruchu, wielkość, HP, koszt, wymagania fazy, dopuszczalne stanowiska, uzbrojenie, zasoby, zasięg dowodzenia, akcje, priorytety, widok, lokalizacja tekstu. UnitState: ID, owner, health, position, currentOrder, status, ammunition, lastAction, assignedBuildingId, stats.

Najpierw jeden w pełni działający garnizon i jedno proste mobilne wsparcie. Następnie snajper, wieżyczka, moździerz, ciężkie jednostki obszarowe, pojazdy ochrony, policja i ratownicy. Rodziny jednostek mają różne role, koszty i ograniczenia. Nie kopiować wprost realnych systemów uzbrojenia ani parametrów — to abstrakcyjne profile gry.

Stanowiska: na ziemi, w budynku, na dachu jeśli dostępne, wodne, mobilne. Przypisanie do budynku nie może być fałszywą pozycją w środku nieprzechodniej bryły. Po zniszczeniu lub dezaktywacji budynku jednostka przechodzi w jawny stan utraty stanowiska. Selekcja i sterowanie po ID. Rozkazy ruch, zatrzymaj, utrzymaj pozycję, automatyczny wybór celu, zmień priorytet. Rozkaz nie wchodzi w życie, jeśli niezgodny z właścicielem lub fazą.

Grupa jednostek: nie dzielić budżetu i amunicji przez liczbę zaznaczonych przez przypadek. Rozkaz grupowy ma jawny wynik pełny/częściowy, listę odrzuconych obiektów. Formacje tylko dla mobilnych jednostek, bez sztucznego przenoszenia osób. Ruch i atak mogą mieć różne statusy, UI pokazuje, dlaczego jednostka nie wykonuje rozkazu.

## 15. Walka i zasoby — abstrakcyjny system gry

Walka opiera się o profile w konfiguracji: targetTypes, range, cooldown, resourceCost, effectKind, delay, affectedFactions, lineOfSightRule. Nie kopiować danych rzeczywistej broni. Rozstrzygnięcie: legalny cel -> widoczność według profilu -> gotowość -> zasób -> zaplanowany efekt -> resolver -> zdarzenia. Bezpośredni i opóźniony efekt korzystają z jednego systemu obrażeń. Wizualna trajektoria nie zmienia wyniku.

Amunicja: stan magazynka i zapasów, czas przeładowania, źródło uzupełnienia, limit. Jednostka z pustym magazynkiem nie może generować obrażeń. Premie radia, dowodzenia, zaopatrzenia i zbrojowni mają grupę, źródło, zakres i warunki. Utrata strefy przerywa lub zmienia uzupełnianie według konfiguracji; nie kasuje jednostki ani nie resetuje amunicji. Magazynek nie uzupełnia się ponad limit. Każde rozliczone trafienie, wyeliminowanie i uszkodzenie ma identyfikator zdarzenia; statystyki agregowane, nie liczone z cząsteczek.

Ogień sojuszniczy: jawna macierz reguł trybu dla efektów automatycznych i aktywowanych ręcznie; żadnego niejawnego wyjątku w rendererze. W zwykłym trybie preferować ochronę własnych jednostek i czytelne ostrzeżenia. W trudnych trybach skutki muszą być zapowiadane, a nie odkrywane po utracie całej populacji. Nie dopuszczać do celowania w niedozwolony obszar, jeśli reguły go chronią. W grze wyświetlać wyjaśnienie braku ostrzału: bez celu, przeszkoda, brak amunicji, przeładowanie, zakaz rozkazu.

## 16. Aktywne dowodzenie, ekonomia i wsparcie

Dwie odrębne kategorie zasobów są wystarczające na początku: budżet planowania i ograniczone punkty wsparcia podczas epidemii (jeśli zatwierdzi to balans). Nie dodawać osobnych walut dla każdego pojazdu. Budżet to fikcyjna liczba gry, nie rynkowa cena wyposażenia. Każdy koszt ma pozycję w księdze: zakup, przesunięcie, rabat, zwrot, naprawa, wsparcie. Wydane środki + dostępne + zwrócone zgodnie z regułą = przyznany budżet. Ujemny budżet jest błędem, chyba że tryb jawnie wprowadza kredyt (niezalecane).

Zdolności: rejestr ID, wymagania loadoutu, koszt, ładunki, odnowienie, faza, podgląd, walidacja celu, opóźnienie realizacji, warunki anulowania. Pierwsze zdolności mają wspierać ratowanie ludzi: komunikat, punkt zbiórki, mobilny zespół, transport. Kolejne to abstrakcyjne wsparcie wojskowe i efekty obszarowe. Nie projektować realnych instrukcji użycia uzbrojenia ani fizycznych parametrów materiałów wybuchowych.

Reguła antydominacji: żadna pojedyncza zdolność nie powinna automatycznie wygrywać większości map w pierwszych sekundach. Jeśli testy to pokażą, zastosować informację z opóźnieniem, ograniczenia scenariusza, cenę alternatywną, cele ochrony ludności, limity użycia i czytelne kontrgry. Nie stosować ukrytego sztucznego blokowania przycisku. Wszystkie ograniczenia widoczne w opisie.

Pojazd kołowy korzysta z grafu dróg i profilu przejezdności, śmigłowiec z osobnego ruchu w przestrzeni gry i legalnych stref załadunku, jednostka wodna z połączonej powierzchni wody. Wyjazd z mapy to zdefiniowany portal. Jeśli najbliższy portal przestaje być dostępny, system wybiera alternatywę lub jawnie kończy misję zgodnie z regułą. Pasażerowie mają listę ID, nie tylko licznik.

## 17. Zniszczenia i środowisko

Stan budynku/mostu/obwodu: intact, damaged, disabled, destroyed, repairing. Geometria źródłowa pozostaje; runtime wybiera powierzchnie przechodnie, status funkcji i wizualny wariant. Zniszczenie mostu aktualizuje graf wszystkich odpowiednich profili, nie tylko wygląd. Każda osoba na zmienionym obszarze ma jawne rozstrzygnięcie bez teleportacji: pozostaje na dostępnej części, ewakuacja kontrolowana lub skutek scenariusza. Test rozdziela los osób i pojazdów.

Ogień to abstrakcyjny obszar zagrożenia o czasie trwania i intensywności w grze. Cywile unikają, jednostki reagują według profilu. Dym jest warstwą wizualną z limitem, nie osobnym źródłem obrażeń bez reguły. Jeśli w przyszłości rozprzestrzenianie zależy od pogody, będzie to uproszczony system na potrzeby fikcyjnego świata; nie wprowadzać realistycznego modelu szkodliwego oddziaływania. Pożar i zniszczenia nie mogą generować nieskończonej pętli zdarzeń. Naprawy współdzielą system transakcji i aktualizacji świata.

## 18. UI — przebudowa organizacji, nie kolejny pasek

Ekran główny: Nowa operacja, Kontynuuj, Biblioteka map, Samouczek, Ustawienia, informacje. Kampania i co-op dopiero, gdy działają. Nowa operacja: wyszukiwarka z rozróżnieniem miejscowości o tej samej nazwie, rozmiar, tryb, poziom trudności, podgląd danych, odprawa. Nie wymagać ponownego pobrania identycznej mapy.

Gra: górna belka tylko najważniejsze liczniki, czas i faza. Lewy/dolny panel zakładek narzędzi, prawy inspektor, minimapa, powiadomienia z kolejką. Mapa zajmuje większość powierzchni. Wyświetlanie wielu informacji na żądanie (zasięgi, pokrycie, ruch, zapasy, zagrożenie). Żadnych stale otwartych paneli administracyjnych.

Faza planowania: Strefy, Obrona, Budynki, Ewakuacja, Inspekcja. Faza epidemii: Dowodzenie, Ewakuacja, Wsparcie, Inspekcja. Każda karta narzędzia ma ikonę SVG, nazwę, koszt, skrót, warunki, stan i informację o powodzie niedostępności. Stan aktywności nie zależy od kolejności DOM. Wskazówki pokazują się na hover/focus i na dotyk, nie wymagają myszki.

Selekcja: klik wybiera, przeciąganie w trybie selekcji zaznacza grupę, środkowy przycisk lub osobny gest przesuwa kamerę. Prawy przycisk anuluje aktywne narzędzie lub wydaje rozkaz według trybu; ESC zawsze anuluje najwyższy modal/narzędzie. Brak konfliktu z menu przeglądarki poza mapą. Scroll/pinch przybliża do kursora/punktu gestu. Gest dwóch palców nigdy nie buduje. Przestawianie konstrukcji w planie ma podgląd i ten sam ID, koszt różnicy, możliwość anulowania.

Cofnij/Ponów: w planowaniu transakcje, nie cofanie całej epidemii. Historia planu z limitem pamięci. Zmiana po cofnięciu usuwa gałąź redo. Refund All wymaga potwierdzenia, pokazuje co będzie usunięte i kwotę zwrotu. Ponowienie operacji zachowuje zatwierdzony plan, nie poprzednie uszkodzenia. Przy zmianie mapy/wersji konfiguracji plan jest walidowany i konflikt pokazany.

### Inspektor

Pokazuje typ, stan, właściciela, HP, funkcje, pojemność, osoby, przypisania, zasoby, aktualny rozkaz, premie z konkretnych źródeł, przyczynę braku działania. Przy wielu obiektach agreguje porównywalne wartości, a różne stany oznacza jako mieszane. Przycisk Pokaż na mapie centruje kamerę. Zniszczone obiekty nie powinny pozostawić wiszącej selekcji. Raport zdarzeń umożliwia przejście do miejsca fikcyjnego zdarzenia.

### Dostępność i telefon

100dvh, safe-area, brak poziomego przewijania całej strony, przyciski dotykowe docelowo min. 44×44 CSS px (kompaktowe wyjątki tylko po testach). Układ w 390×844, 844×390, 1280×720, 1366×768, 1920×1080. Panele wysuwane nie zasłaniają jednocześnie mapy i akcji. Fokus klawiatury, poprawny dialog, Escape, ARIA, kontrast, alternatywny kod kształtu dla stanu stref i jednostek, nie tylko kolor. Opcja ograniczonego ruchu i efektów błysku. W ustawieniach reset wybranej kategorii, bez resetu zapisów i progresji.

## 19. Grafika i audio

Priorytet to czytelność małych jednostek i zależności, nie fotograficzny realizm. Własny styl mapy operacyjnej, prawdziwe obrysy, spokojna paleta terenu, kolor i kształt frakcji, prosty model wysokości. Detale dachów i roślinności są estymacją artystyczną. Jednostki są płynne, bez losowego migotania, a ich reprezentacja LOD nie zmienia rzeczywistych kolizji. Obszar zagrożenia i ochrona mają odmienne wzory, status uszkodzenia odczytywany z runtime.

Pipeline: cache terenu -> drogi -> budynki -> warstwy taktyczne -> konstrukcje -> jednostki -> efekty -> selekcja -> etykiety. Culling i poziomy szczegółowości według ekranu. Nie rysować całej geometrii co klatkę, ale aktualizować cache po zmianie danych. Przy dalekim zoomie nie znikają liczebności tłumu. Renderer alternatywny dopiero po dowodzie w benchmarkach. Zmiana rendererów nie wpływa na checksum.

Audio: oryginalne lub licencjonowane zasoby, oddzielne kanały UI, muzyka, otoczenie, tłum, zdarzenia. Dźwięki masowe agregować przestrzennie i limitować. Nie odtwarzać 1000 dźwięków jednocześnie. Pauza i wyciszenie działają natychmiast. Opcja wyłączenia hałasu tłumu i alarmów bez utraty komunikatu wizualnego. Alarm ma priorytet i możliwość ograniczenia częstotliwości. Nie kopiować głosów ani dźwięków oryginału.

## 20. Kampania, scenariusze i trudność

Każdy etap ma własny ScenarioDefinition: ID, wersja mapy, granica, seed, populacja, początkowe warunki, budżet, loadout, cele, reguły infekcji, czas, dopływy, dozwolone zdolności i zestaw trudności. Gra standardowa nie losuje niejawnych utrudnień. Sandbox umożliwia eksperymenty, ale nie przyznaje porównywalnych nagród rankingowych.

Kampania może rosnąć od małej wsi przez miasteczka do dużych miast. Pierwszy rozdział ma uczyć jednej rzeczy naraz: podstawowa strefa, następnie ewakuacja, zapasy, alternatywne wejścia, później transport i wielostrefowe decyzje. Każdy etap oferuje co najmniej dwie sensowne strategie w testach. Nie zakładać, że większa mapa automatycznie jest ciekawsza. Scenariusze testowe mogą bazować na Janiku, Kunowie i różnych typach polskiej geografii; konkretna zawartość wymaga projektu i sprawdzenia map.

Trudność zmienia jawne reguły: zasoby, parametry fikcyjnych przeciwników, presję czasu, ryzyko, ograniczenia wsparcia, a nie niejawnie skuteczność kliknięć. Tryb dostępności może zmniejszać tempo lub ostrzeżenia nie wpływając na możliwość nauczenia się gry. Loadout: wybór sprzętu przed operacją, ograniczenia slotów, odblokowania. Zmiana loadoutu nie niszczy zapisanej kampanii; obiekt niedostępny w aktualnym zestawie jest wyjaśniany i migrowany według reguły.

Progresja: nagrody przyznawane dokładnie raz po poprawnym rozliczeniu. Odznaki według jawnych progów, osobne kategorie dla trudności i wersji reguł. Wynik opiera się przede wszystkim na ocalonych, potem dodatkowych celach i ograniczeniu strat. Nie projektować systemu premiującego samo generowanie i zabijanie większej liczby zombie. Raport pokazuje chronionych na koniec, wywiezionych, zmarłych, zakażonych i osoby o nieznanym statusie jako błąd lub osobną kategorię historyczną. Statystyki eliminacji są pomocnicze.

## 21. Edytor, biblioteka map i społeczność

Edytor jest adapterem tego samego World i ScenarioDefinition. Nie tworzyć osobnej mechaniki. Narzędzia: granice, obiekty, warstwy terenu, drogi, wejścia, strefy bez początkowej populacji/infekcji, parametry etapów, fale, cele, budżet, test rozgrywki. Cofanie zmian, walidacja, test dostępności ważnych celów, podgląd listy braków. Wielokąty mają walidację samoprzecięć, otworów, przecięcia granic, wersji.

Eksport ma wersję schematu, mapę, licencję, deklarację źródeł, seed i zasady, limit rozmiaru. Import nie wykonuje kodu. Scenariusz społeczności to dane, nie dowolny JavaScript. Podpis/skrót pliku do integralności i wersjonowania, nie utożsamiać z bezpieczeństwem. Nie akceptować zasobów z dowolnych zewnętrznych URL bez walidacji. Biblioteka offline umożliwia nadawanie nazw, filtrowanie, usuwanie i duplikowanie. Publikacja społeczności wymaga moderacji treści, limitów i zgody na udostępnienie.

## 22. Multiplayer — po stabilizacji singleplayera

Dwuosobowe PvE jest logicznym początkiem. Jeden autorytatywny GameSession na serwerze, klienci wysyłają komendy i otrzymują snapshoty/delty. Nie wprowadzać osobnego kodu zachowania zombie. Deterministyczność przydatna do odtwarzania i diagnostyki, lecz klient nie jest zaufanym arbitrem. Zabezpieczyć wejście, rozmiary wiadomości, częstotliwość, ID właściciela, poprawność sekwencji, fazę i wersję mapy. Tokeny pokoju nie trafiają do publicznych logów.

Pokoje prywatne/publiczne, gotowość, zgodność wersji, transfer legalnych danych mapy z limitem rozmiaru i sumą kontrolną. Stan gotowości po zmianie planu ma jawną regułę, nie przypadek zależny od kliknięcia. Wspólna ściana i funkcje budynków mogą mieć różne uprawnienia, ale rozliczenie kosztu jest zawsze właściciela. Rozłączenie: pauza lub jawny timeout, ponowne połączenie z zachowaniem własności, nie przekazywać wszystkich obiektów hostowi. Serwerowe rankingi tylko dla zweryfikowanych zasad i wersji; sandbox i modowane scenariusze oddzielnie. Żadne obietnice online przed testem dwóch przeglądarek i zasymulowanej utraty połączenia.

## 23. System zapisu, migracji i odtwarzania

Rozdzielić profil użytkownika, postęp kampanii, zapis sesji, plan, replay, cache map i ustawienia. Format ma schemaVersion, rulesetVersion, worldHash, scenarioId, entityCounters, rngState, phase, tick, rejestry i historię poleceń. Zapisać tylko to, co potrzebne do odtworzenia; cache wyliczalne może być odbudowane, jeśli nie zmienia kolejnego kroku.

Migracja 0.5.0: stara osoba zachowuje ID, saved/dead bez encji trafiają do jawnych historycznych liczników, konstrukcje dostają deterministyczne ID, bramy bez open są otwarte, strefy przeliczają status i integralność. Jeśli brak geometrii nie pozwala na rekonstrukcję, zapis jest otwierany w trybie kompatybilnym albo czytelnie odrzucany z możliwością eksportu oryginału. Nie nadpisywać przed udaną migracją. Migracja działa na kopii.

Replay: mapa, seed, wersja reguł, komendy i okresowe checksum. Porównanie pomiędzy różnymi wersjami nie jest gwarantowane, chyba że utrzymujemy stary ruleset. Dwa replaye tej samej wersji dają ten sam stan. Przy rozbieżności raportuje się pierwszy tick i system, nie tylko końcowy hash. Save sloty: ręczne, automatyczny, przed startem, przed migracją; quota i błędny import nie usuwają poprzedniego slotu. Eksport ma format do przeniesienia w przeglądarce.

## 24. Balans i ekonomia decyzji

Balans projektować na fikcyjnych współczynnikach i testach, nie kopiować realnych ani niezweryfikowanych wartości. Najpierw bazowy scenariusz o małej populacji, jedna strefa, jeden garnizon, ograniczone zasoby. Zmieniać tylko jeden parametr w eksperymencie, zapisując seed, wersję, wynik i powód. Utrzymywać fixture kilku strategii (kompaktowa ochrona, rozproszona ewakuacja, mobilne wsparcie, podejście mieszane).

Metryki: czas pierwszej znaczącej decyzji, czas bez dostępnej akcji, liczba odrzuconych komend, skuteczność ratowania, udział strat przez nieosiągalne cele, średni czas oczekiwania na wejście, udział kosztu fortyfikacji/wojska/ewakuacji, wykorzystanie zdolności, liczba jednostek bez amunicji, częstotliwość ponawiania planu, p95 kroku. Nie maksymalizować jednej metryki kosztem wszystkich.

Reguły projektowe: każda jednostka musi mieć powód do wyboru i powód do pominięcia. Duża strefa ma zalety pojemności, ale koszt obwodu i trudność zarządzania; mała jest tańsza, lecz pojemność ograniczona. Wielość bram poprawia przepustowość, ale zwiększa obsługę i warunki ochrony. Logistyka nie może być nudnym oczekiwaniem — gracz dostaje informację i narzędzie reakcji. Jeśli jedna strategia wygrywa wszystkie fixture, zmienić zależności, a nie losowo zwiększać HP przeciwnika.

Przykładowy model punktacji do testów: wynik ratowania jako odsetek ludności początkowej, osobno cele dodatkowe, czas jako rozstrzygnięcie remisu w danym trybie. Nie dodawać łącznej liczby eliminacji do głównego wyniku bez limitu, bo zachęca do generowania strat. Odsetek populacji nie może przekraczać 100% przez dopływ jednostek zewnętrznych. Osoby wywiezione i chronione na koniec liczą się jako uratowane według celu, ale są jawnie osobnymi kategoriami.

## 25. Jak przewyższyć oryginał — wyróżniki, nie lista obietnic

### A. Przyczyny porażki zamiast zgadywania (P1)

Po operacji oś czasu wskazuje pierwsze przerwanie obwodu, nieosiągalne cele, wyczerpanie zasobów, utratę funkcji budynków, przeciążenie przejść. Kliknięcie przenosi kamerę do miejsca, a replay pozwala odtworzyć krótkie okno. Przed operacją przewidywanie ryzyka na podstawie przechodniości i pojemności, nie obietnica przewidzenia losowej epidemii. Gracz wie, jaki problem rozwiązać następnym razem.

### B. Prawdziwy charakter małych miejscowości (P1)

Gęstość i funkcje zabudowy wpływają na rozgrywkę. System porównuje dostępność instytucji, możliwości zbiórki, rozproszenie ludności. Mapa wsi nie jest tylko łatwiejszą wersją miasta. Fikcyjne misje regionalne mogą łączyć wsie w scenariusze wieloetapowe. Brak dokładnych danych oznaczany jako estymacja, a nie informacja o realnych mieszkańcach.

### C. Inteligentna ewakuacja i zrozumiałe kolejki (P0)

Cele uwzględniają dostępność, zagrożenie, przepustowość i miejsce. Gracz może zobaczyć, czemu tłum stoi. Alternatywy są wybierane bez oscylowania. Nie potrzeba ręcznie kierować każdą osobą, ale decyzja o sieci ewakuacyjnej ma istotne konsekwencje.

### D. Rzeczywista ochrona, wielowarstwowe strefy i logistyka (P0)

Chronieni pozostają zagrożeni, dopóki nie opuszczą mapy lub nie zakończy się operacja. Wewnętrzny obwód działa mimo utraty zewnętrznego. Budynki mogą mieć kilka zastosowań, a ich zdolności zależą od ochrony. Wspólna infrastruktura naprawy i zaopatrzenia daje alternatywę dla ciągłego kupowania kolejnych jednostek.

### E. Planowanie bez frustracji (P0)

Undo/redo, podgląd kosztów, przenoszenie, zapis i ponowienie planu, weryfikacja dostępności wejść, logiczne kategorie narzędzi. Użytkownik może zmieniać strategię bez przeklikiwania wszystkich obiektów od początku. Wszystkie te funkcje działają na telefonie, nie tylko myszką.

### F. Długofalowa kampania regionalna (ODROCZONE)

Ocalona ludność i decyzje z poprzednich etapów mogą wpływać na późniejsze fikcyjne cele, ale nie powodować nieodwracalnego utknięcia kampanii bez możliwości powtórzenia. Decyzje mają czytelne konsekwencje, nie losowe kary. Wersja podstawowa najpierw ma działać jako osobne operacje. Dopiero później regionalna kampania, noc/dzień, pogoda, energia i zapasy wieloetapowe — każdy system tylko jeśli zwiększa liczbę ciekawych decyzji.

### G. Otwarty edytor i przejrzyste scenariusze (P2)

Własne scenariusze z Polski, kontrolowane wersje map, eksport danych, replay, wyzwania. Opcje dostępności, szybkie ładowanie cache i wygodna gra w przeglądarce mogą być przewagą produktu. Nie obiecujemy, że przewaga została osiągnięta; potrzebne testy porównawcze z graczami.

## 26. Wydajność i budżety jakości

Dane historyczne z docs/DEFENSE.md: Janik, 5000 jednostek, średnia z 19 kroków bez pierwszego: bez strefy 74,05 ms, otwarta 116,27 ms, zamknięta 69,48 ms; krok docelowy 125 ms. Pierwszy krok 155–253 ms. Nie są to wyniki nowej implementacji ani test pełnej epidemii. Wcześniejszy headless 100000 dotyczył krótkich scenariuszy rastrowych i przekraczał budżet; nie deklarować 100000 w interaktywnej mapie.

Proponowane cele jakości (do walidacji na jasno wskazanym sprzęcie):

- Mała mapa 650 osób: p95 tick <= 40 ms, brak narastającego backlogu przy x1; desktop 60 FPS jako cel.
- Standard 5000 osób: p95 <= 100 ms i p99 <= 125 ms na wybranym sprzęcie referencyjnym, osobno najgorszy koszt rewizji topologii; desktop co najmniej stabilne 30 FPS, aspiracja 60.
- Telefon: stabilne 30 FPS przy zdefiniowanym scenariuszu mobilnym, bez nadmiernego nagrzewania, błędów dotyku i niekontrolowanego wzrostu pamięci.
- 10 km: najpierw poprawność portali i pokrycia; publikacja liczby obsługiwanych osób dopiero po pomiarach. 25000+ jako eksperyment, nie obietnica.

Benchmarki: 650/1000/5000/10000/25000 osób; wieś, centrum miasta, most, las, zagęszczony tłum, wielostrefowa obrona; minimum 3 seedy, pełna długość operacji, osobno start i steady-state, x1 i x4. Zapis p50/p95/p99/max, liczba kroków, backlog, FPS, czas renderowania, pamięć, liczba zapytań, rewizje, liczba nieosiągalnych celów i checksum. Nie porównywać różnych scenariuszy jako optymalizacji. Wydajność mierzyć przy identycznym zestawie funkcji; przy zmianie reguł wyjaśnić różnicę.

Optymalizacja kolejno: profilowanie -> redukcja niepotrzebnych obliczeń -> cache i indeksy -> harmonogram AI -> struktury pamięci -> worker -> WebGL/Wasm tylko w zmierzonym wąskim gardle. Worker symulacji wymaga protokołu, ograniczenia kolejki, bezpiecznego snapshotu, fallbacku i porównania deterministyczności. Renderowanie nie może spowolnić lub przyspieszyć reguł gry.

## 27. Testowanie i definicja ukończenia

Każde zadanie backlogu ma test negatywny, pozytywny i przypadek graniczny, zależnie od rodzaju. Testy headless: reguły, bilans, identyfikatory, koszt, deterministyczność, legalność celu. Integracyjne: zależności, zniszczenia, zmiany topologii, zapis po zdarzeniu, powtórka. Playwright: narzędzia, podgląd, telefon, gesty, odrzucone komendy, ekran wyników. Testy danych: geograficzna geometria, licencja, uszkodzone pliki, offline. Fuzz: ograniczone wielokąty, nieprawidłowe komendy, kolejności zdarzeń, payloady snapshotów, limity. Testy wydajności nie służą do ukrywania błędów.

Definicja done: działający kod, pełny kontrakt mechaniki, integracja z innymi systemami, UI i komunikat błędu, własność i fazy, kompatybilność zapisu, testy, udokumentowane ograniczenia, benchmark gdy dotyczy, kontrola regresji. Żaden checkbox nie jest zamknięty tylko dlatego, że istnieje plik lub przycisk. Wymagania z [AUDIT-CHECKS.md](AUDIT-CHECKS.md) to plan testów, nie wyniki zaliczone.

Ręczne testy gry: grupa nowych graczy nieznająca oryginału, grupa znająca oryginał, urządzenia mobilne. Obserwować bez podpowiadania: czy rozumieją cele, jak odnajdują narzędzia, czy potrafią zdiagnozować porażkę. Przewaga nad oryginałem jest hipotezą do zbadania, nie deklaracją marketingową.

## 28. Kolejność wdrażania — bramki zamiast chaosu

S0 (teraz): dokumentacja, reprodukcje, lista ryzyk. Nie modyfikować gry przy okazji audytu.

S1: AUD-F01–F09, wspólne kontrakty świata, stabilne ID, CommandResult, walidacja zapisów, fazy, UI registry, testy reprodukcji. Nie trzeba przepisywać całego repo; migrować działającą ścieżkę po kawałku. Bramka: stare mechaniki działają, poprawione reprodukcje, brak regresji w benchmarkach, plan da się edytować i ponawiać.

S2: stan budynków i populacji, odwracalna ochrona, wejścia, pojemność, ewakuacja. Bramka: jedna osoba zachowuje ID, przełamanie obwodu naraża osoby ponownie, nie ma podwójnego zaliczenia.

S3: AI, nawigacja, bramy i korytarze, zatory, wielostrefowość, debug. Bramka: fixture niedostępnych celów i zmian obwodu, długie testy. Poprawność na 600 m i 10 km testowana osobno.

S4: jeden pełny garnizon, uzbrojenie, amunicja, zaopatrzenie i inspektor. Bramka: wyczerpanie, odzyskanie zasobów, zmiana ochrony, brak ognia przy nielegalnym celu, replay. Dopiero następnie katalog jednostek i mutacji.

S5: aktywne dowodzenie, transport, wsparcie, zniszczenia i naprawy, raport. Bramka: każdy pasażer rozliczony, brak softlocka po zmianie mapy, kilka sensownych strategii.

S6: pełna odprawa, kampania, progresja, trudność, samouczek, audio i testy z użytkownikami. S7: edytor i społeczność. S8: multiplayer. Optymalizacja i UX na każdym etapie. Nie rozbijać pierwszego pionowego wycinka na miesiące pracy nad samymi abstrakcjami.

## 29. Standard prac w repo i na VPS

Przed implementacją: pobrać aktualny main, zapoznać się z AGENTS.md i aktualnymi dokumentami, wybrać ID, sprawdzić zależności, zapisać decyzję i test. W trakcie: małe, testowalne commity, żadnych atrap, zachować TypeScript strict i granice modułów. Po zmianie: npm ci, npm run verify, node scripts/check-design.mjs, odpowiednie benchmarki, test migracji, raport z wynikami, aktualizacja backlogu. W dokumentacji zawsze podać wersję i prawdziwe wyniki, nie wymyślać PASS.

Wdrożenie: istniejący VPS z prefiksem /tavern-of-zombies/, izolacja pozostałych gier, test w katalogu wydania, przełączenie dopiero po weryfikacji, rollback poprzedniej wersji, kontrola zewnętrzna. Nie używać Render/Vercel. Dokumentacja sama w sobie nie wymaga wymuszonego wdrożenia; obecny mechanizm automatyczny może odczytać commit. Nigdy nie kasować zapisów użytkowników przez aktualizację.

### Obowiązkowy szablon przyszłego zadania

ID i cel; źródło dowodu (kod/ref/projekt); stan bieżący; warunki wejścia; model danych i stany; komendy; reguły; przypadki szczególne; zależności; UI; wpływ na zapis i replay; testy; wydajność; migracja; rezultat i pozostałe ograniczenia. Jeśli czegoś nie potwierdzono — oznaczyć NIEZNANE. Jeśli mechanika wciąż nie jest użyteczna dla gracza — nie zamykać zadania.

## 30. Ostateczne kryterium: lepsza gra, nie większa lista funkcji

Kompletna pierwsza operacja jest ważniejsza niż pięćdziesiąt niepowiązanych jednostek. Docelowo nowy gracz potrafi zaplanować ochronę, rozumie jak działa populacja, może świadomie zmienić plan w trakcie zagrożenia i z raportu dowiaduje się, co poprawić. Doświadczony gracz ma kilka równorzędnych strategii, różnorodne mapy, wyraźne kontrgry i możliwość eksperymentowania. Gra działa stabilnie na PC i telefonie, a każda mechanika jest powiązana z resztą świata. Dopiero potwierdzenie tych cech testami pozwala mówić o przewadze nad oryginałem.

**Następne zadanie: naprawić potwierdzone defekty AUD-F01 i AUD-F02, ustanowić stabilne identyfikatory i wspólne reguły, następnie wykonać pionowy wycinek z trwałą populacją. Nie dodawać nowych rodzin uzbrojenia przed uporządkowaniem tej podstawy.**
