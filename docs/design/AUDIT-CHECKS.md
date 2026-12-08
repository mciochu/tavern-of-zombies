# Katalog szczegółowych prób akceptacyjnych — rozszerzenie wielkiego audytu

Każda pozycja jest projektowanym testem, nie zaliczonym testem ani osobnym statusem backlogu. ID AUD-T są trwałe. Powiązania wskazują istniejące rodziny wymagań; skrót z ukośnikiem oznacza kolejne ID w tej samej rodzinie. Zapis wykonania powinien zawierać fixture, seed, wersję, oczekiwany i faktyczny wynik, lokalizację testu oraz checksum, jeśli dotyczy. Nie zamykać mechaniki na podstawie samego istnienia wiersza.

## Silnik, stan i transakcje

Powiązanie: CORE-05/07/08/10.

- [x] AUD-T001 — Usunięcie wszystkich segmentów w planie zwalnia obszar strefy; ponowna budowa działa.
- [x] AUD-T002 — Zduplikowana barykada w snapshot jest odrzucana; legalne sąsiadujące segmenty pozostają poprawne.
- [x] AUD-T003 — Odrzucona komenda nie zużywa seeda, ID, środków ani czasu.
- [x] AUD-T004 — Przesunięcie konstrukcji zachowuje ID i właściciela.
- [x] AUD-T005 — Zapis po zniszczeniu i jego odczyt zachowują status obwodu.
- [x] AUD-T006 — Replay po N krokach jest identyczny z sesją bez renderowania.
- [x] AUD-T007 — Zmiana FPS nie wpływa na checksum dla ustalonej liczby ticków.
- [x] AUD-T008 — Przejście z planu do epidemii blokuje bezpłatną edycję.
- [x] AUD-T009 — Komenda po zakończeniu jest odrzucona bez efektu.
- [x] AUD-T010 — Zapis z uszkodzoną referencją do obiektu jest odrzucany.
- [ ] AUD-T011 — Historyczny zapis 0.5 zachowuje wszystkie liczniki i nie tworzy losowych ocalonych.
- [ ] AUD-T012 — Fixture demo i wektor mają te same reguły ochrony i kosztów.

## Geografia i dane

Powiązanie: WORLD-01/05/06/08/10/12.

- [ ] AUD-T013 — Dwie osady o identycznej nazwie są rozróżnialne przez ID i jednostkę administracyjną.
- [ ] AUD-T014 — Import czterech kwadrantów usuwa duplikaty OSM bez gubienia geometrii.
- [ ] AUD-T015 — Most ponad wodą łączy właściwe powierzchnie; tunel nie jest skrzyżowaniem na jednym poziomie.
- [ ] AUD-T016 — Budynki z otworami mają poprawne kolizje i klasyfikację.
- [ ] AUD-T017 — Brak danych w części mapy nie generuje fikcyjnych domów bez oznaczenia.
- [ ] AUD-T018 — Nieosiągalne wejście nie jest zastępowane teleportacją.
- [ ] AUD-T019 — Zmiana aktywnej granicy nie udostępnia terenu poza scenariuszem.
- [ ] AUD-T020 — Przerwanie pobierania pozostawia poprzednią sesję i mapę.
- [ ] AUD-T021 — Mapa z cache działa offline i zachowuje licencję oraz wersję.
- [ ] AUD-T022 — 10 km i 600 m zachowują rzeczywiste szerokości przejść.

## Budynki i funkcje

Powiązanie: BLD-03/04/05/08/09/10/14/16.

- [ ] AUD-T023 — Powierzchnia, a nie liczba tagów, określa udział populacji.
- [ ] AUD-T024 — Brak danych wysokości jest jawnie estymowany.
- [ ] AUD-T025 — Budynek na granicy ma prawidłowy procent pokrycia z otworami.
- [ ] AUD-T026 — Przestawienie obwodu przelicza uprawnienia funkcji.
- [ ] AUD-T027 — Zniszczony budynek przestaje udzielać premii, nie gubi przypisanych osób.
- [ ] AUD-T028 — Brak wejścia blokuje funkcję wymagającą dostępu z wyjaśnieniem.
- [ ] AUD-T029 — Jedno stanowisko nie jest zajęte dwukrotnie.
- [ ] AUD-T030 — Równorzędne premie tego samego typu nie mnożą się przez strefy.
- [ ] AUD-T031 — Funkcja aktywna w niechronionej strefie zachowuje stan, lecz traci warunkowy bonus.
- [ ] AUD-T032 — Zmiana ceny podczas planowania rozlicza tylko jedną transakcję.

## Populacja i bilans

Powiązanie: POP-05/06/08/09/10.

- [ ] AUD-T033 — Rozdział ludności w budynkach sumuje się do populacji scenariusza.
- [ ] AUD-T034 — Osoba chroniona nadal jest w sesji pod tym samym ID.
- [ ] AUD-T035 — Przełamanie obwodu przywraca zagrożenie bez teleportacji.
- [ ] AUD-T036 — Ewakuowany nie wraca do aktywnej populacji.
- [x] AUD-T037 — Zakażenie tej samej osoby przez kilka kontaktów jest rozliczane raz.
- [ ] AUD-T038 — Zewnętrzne wsparcie nie zwiększa liczby mieszkańców.
- [ ] AUD-T039 — Mobilizacja cywila zachowuje jego ID i ledger.
- [ ] AUD-T040 — Śmierć osoby zakażonej nie tworzy dodatkowej osoby w aktualnym stanie.
- [ ] AUD-T041 — Przepełnienie strefy nie usuwa nadmiarowych osób.
- [ ] AUD-T042 — Raport końcowy rozdziela ochronę, wywóz, zakażenie i śmierć.

## Zachowanie tłumu

Powiązanie: CIV-02/04/05/08/09/10/11/13.

- [ ] AUD-T043 — Cywil ucieka od zauważonego zagrożenia zamiast najkrótszą trasą ku niemu.
- [x] AUD-T044 — Panika wygasa po określonym czasie symulacji.
- [ ] AUD-T045 — Spokojny cywil korzysta z osiągalnego pobliskiego wejścia.
- [ ] AUD-T046 — Nieosiągalna brama za rzeką nie jest wybierana przed dostępną.
- [ ] AUD-T047 — Wąskie przejście zachowuje przepustowość bez bezczynnej oscylacji.
- [ ] AUD-T048 — Zmiana celu nie powoduje zawracania co tick.
- [ ] AUD-T049 — Koniec korytarza nie przyciąga cywila z powrotem do początku.
- [ ] AUD-T050 — Przecięcie korytarzy ma deterministyczną regułę.
- [ ] AUD-T051 — Pożar w świecie gry wywołuje zmianę intencji zgodnie z profilem.
- [ ] AUD-T052 — Utrata wszystkich celów prowadzi do jawnego zachowania awaryjnego.
- [ ] AUD-T053 — Osoby poza ekranem podlegają tym samym regułom.
- [ ] AUD-T054 — Przyspieszenie czasu nie zmienia sekwencji wyników.

## Nawigacja

Powiązanie: CORE-05,WORLD-10,CIV-05,QA-03.

- [x] AUD-T055 — Rzeczywiste przejście o małej szerokości jest osiągalne także na mapie 10 km.
- [ ] AUD-T056 — Profil pojazdu nie korzysta z przejścia przeznaczonego dla pieszego.
- [ ] AUD-T057 — Profil pływający ma drogę wejścia i wyjścia z wody.
- [x] AUD-T058 — Po zamknięciu bramy cache nie prowadzi przez nią jednostki.
- [ ] AUD-T059 — Zniszczenie mostu rozdziela odpowiednie składowe grafu.
- [x] AUD-T060 — Po otwarciu nowego przejścia nie trzeba restartować sesji.
- [ ] AUD-T061 — Ruch o dużej prędkości nie przeskakuje ściany w jednym ticku.
- [ ] AUD-T062 — Zatory nie powodują nieograniczonego wzrostu kolejki nawigacji.
- [x] AUD-T063 — Brak trasy nie powoduje nieograniczonego wyszukiwania.
- [x] AUD-T064 — Remisy kosztów mają stabilne rozstrzygnięcie.

## Strefy i fortyfikacje

Powiązanie: ZONE-01/04/06/08/09/10/11/12/13.

- [ ] AUD-T065 — Samoprzecinający się wielokąt jest odrzucany bez kosztu.
- [ ] AUD-T066 — Zerowa powierzchnia i zdublowany wierzchołek są odrzucane.
- [ ] AUD-T067 — Brama nie zamyka się na osobie stojącej w przejściu.
- [ ] AUD-T068 — Stan otwarcia bramy nie oznacza fizycznego zniszczenia segmentu.
- [x] AUD-T069 — Zakażenie wewnątrz obwodu w tym samym kroku zmienia klasyfikację ochrony przed punktacją.
- [ ] AUD-T070 — Zniszczenie jednej części obwodu nie niszczy zdrowych segmentów.
- [ ] AUD-T071 — Utrata zewnętrznej strefy nie dezaktywuje prawidłowej wewnętrznej.
- [ ] AUD-T072 — Dwie bramy w jednej strefie mają odrębne ID i stan.
- [ ] AUD-T073 — Zmiana obwodu nie duplikuje bramy ani kosztu wspólnej ściany.
- [ ] AUD-T074 — Próba budowy przez istniejący budynek stosuje jawne reguły jego użycia jako ściany.
- [ ] AUD-T075 — Przesuwanie obwodu aktualizuje pokrycie budynków.
- [ ] AUD-T076 — Naprawa nie przekracza maksymalnego HP i nie daje darmowego zwrotu.
- [ ] AUD-T077 — Zniszczona brama pozostaje jawnie uszkodzona po wczytaniu.
- [ ] AUD-T078 — Usunięcie strefy w planie nie pozostawia niewidocznego obszaru.

## Ewakuacja

Powiązanie: EVAC-02/03/05/06/07/08/09/10.

- [ ] AUD-T079 — Korytarz ma podgląd rzeczywistej szerokości i ceny.
- [ ] AUD-T080 — Osoba poza obszarem wspólnym korytarza i zbiórki nie dostaje niezamówionej intencji.
- [ ] AUD-T081 — Dezaktywacja broadcastu nie zatrzymuje cywila na zawsze.
- [ ] AUD-T082 — Punkt wywozu ma limit osób na tick.
- [ ] AUD-T083 — Dwa transporty nie rezerwują tej samej osoby.
- [ ] AUD-T084 — Pełny autobus wybiera osiągalne miejsce docelowe.
- [ ] AUD-T085 — Pusty przystanek ma jawny limit oczekiwania.
- [ ] AUD-T086 — Zmiana drogi podczas przewozu nie kasuje pasażerów.
- [ ] AUD-T087 — Zniszczenie pojazdu rozlicza każdego pasażera dokładnie raz.
- [ ] AUD-T088 — Wyładunek nie umieszcza osoby w ścianie.
- [ ] AUD-T089 — Raport oddziela osoby w transporcie od wywiezionych.

## Infekcja i zombie

Powiązanie: INF-01/03/04/07/08/09/10/11.

- [x] AUD-T090 — Zakażenie przez przeszkodę niedozwoloną w profilu nie zachodzi.
- [ ] AUD-T091 — Mutacja ma zachowany PersonId i aktualną pozycję.
- [ ] AUD-T092 — Rozwój HP ma jawny limit i nie zależy od FPS.
- [ ] AUD-T093 — Skupisko mutacji nie generuje jednostek wielokrotnie z jednego zdarzenia.
- [ ] AUD-T094 — Fale spoza mapy mają jawny ledger i warunki czasowe.
- [ ] AUD-T095 — Profil pływający nie zostaje uwięziony przy nabrzeżu bez fallbacku.
- [ ] AUD-T096 — Zombie bez osiągalnego celu nie powoduje softlocka.
- [ ] AUD-T097 — Zniszczenie mostu nie powoduje ruchu po niewczytanym obszarze.
- [x] AUD-T098 — Zakażenie i śmierć w jednym ticku mają ustaloną kolejność i pojedynczy wynik.

## Walka i logistyka

Powiązanie: MIL-01/02/10/12,COM-03/06/08/09/10/12.

- [ ] AUD-T099 — Garnizon jest przypięty do poprawnego stanowiska budynku.
- [ ] AUD-T100 — Jednostka bez celu nie zużywa amunicji.
- [ ] AUD-T101 — Jednostka bez amunicji nie zadaje obrażeń.
- [ ] AUD-T102 — Przeładowanie ma ten sam czas w sekundach przy różnych ustawieniach FPS.
- [ ] AUD-T103 — Utrata ochrony zmienia dostęp do zapasów, nie resetuje magazynka.
- [ ] AUD-T104 — Przywrócenie zapasów nie przekracza limitu.
- [ ] AUD-T105 — Statystyka trafienia nie zależy od włączonych efektów graficznych.
- [ ] AUD-T106 — Cel niedozwolony przez regułę trybu jest odrzucany.
- [ ] AUD-T107 — Zmiana właściciela źródła premii nie nalicza jej obu stronom.
- [ ] AUD-T108 — Zniszczenie stanowiska usuwa przypisanie lub zmienia stan jednostki.
- [ ] AUD-T109 — Rozkaz grupowy raportuje odrzucone obiekty.
- [ ] AUD-T110 — Automatyczne i ręczne zdarzenia używają jawnej macierzy frakcji.

## Dowodzenie i wsparcie

Powiązanie: CTRL-01/02/03/04/06/07/09/10/12.

- [ ] AUD-T111 — Niedozwolona zdolność nie zużywa punktów.
- [ ] AUD-T112 — Ładunki nie odnawiają się po przeładowaniu strony.
- [ ] AUD-T113 — Zdolność w niewłaściwej fazie ma komunikat przyczyny.
- [ ] AUD-T114 — Podgląd celu i zatwierdzenie stosują tę samą walidację.
- [ ] AUD-T115 — Anulowanie nie daje podwójnego zwrotu.
- [ ] AUD-T116 — Opóźnione wsparcie zachowuje moment realizacji po zapisie.
- [ ] AUD-T117 — Transport z uszkodzoną trasą wybiera alternatywę.
- [ ] AUD-T118 — Jednostka mobilna nie teleportuje się do klikniętego celu.
- [ ] AUD-T119 — Jedna dominująca zdolność nie zalicza automatycznie wszystkich testowych strategii.

## Zniszczenia

Powiązanie: DMG-01/02/03/04/05/06/07/08.

- [ ] AUD-T120 — Zniszczenie jest emitowane dokładnie raz.
- [ ] AUD-T121 — Zmiana wyglądu ruiny odpowiada kolizjom runtime.
- [ ] AUD-T122 — Uszkodzony budynek zmienia funkcję zgodnie z progiem.
- [ ] AUD-T123 — Utrata przejścia aktualizuje wszystkie zależne trasy.
- [ ] AUD-T124 — Osoby na niszczonym przejściu są rozliczane bez utraty ID.
- [ ] AUD-T125 — Naprawa przywraca przechodniość dopiero w odpowiednim stanie.
- [ ] AUD-T126 — Wygasły efekt zagrożenia nie wpływa na AI.
- [ ] AUD-T127 — Łańcuch zdarzeń nie wywołuje nieskończonej rekurencji.

## Interfejs i planowanie

Powiązanie: UI-01/02/03/05/06/07/08/09/12/14/15/17.

- [x] AUD-T128 — Wybranie obiektu nie stawia innego obiektu pod kursorem.
- [x] AUD-T129 — Undo i redo przywracają identyczny koszt i geometrię.
- [x] AUD-T130 — Nowa akcja po undo usuwa niedostępną gałąź redo.
- [ ] AUD-T131 — Refund All nie usuwa mapy, postępu ani zapisów.
- [ ] AUD-T132 — Podgląd i faktyczna cena są zgodne po zmianie bonusu.
- [x] AUD-T133 — Zmiana fazy przełącza zakładki narzędzi.
- [ ] AUD-T134 — Każdy wyłączony przycisk ma przyczynę.
- [x] AUD-T135 — Brak zasięgu jest pokazany w inspektorze, nie tylko przez milczenie.
- [x] AUD-T136 — ESC anuluje najbliższy modal lub narzędzie.
- [x] AUD-T137 — Pinch i przesuwanie kamery nie generują komend budowania.
- [x] AUD-T138 — Telefon pionowy ma dostęp do zatwierdzenia i anulowania.
- [x] AUD-T139 — Telefon poziomy zachowuje czytelną mapę i narzędzia.
- [ ] AUD-T140 — Alternatywna kolorystyka posiada dodatkowe oznaczenie kształtem.
- [ ] AUD-T141 — Wybór obiektu z raportu centruje kamerę albo wyjaśnia brak obiektu.
- [x] AUD-T142 — Ponowienie operacji zachowuje plan, nie uszkodzenia z poprzedniej epidemii.

## Scenariusz i progresja

Powiązanie: PROG-01/02/03/04/05/06/07/09/10/11.

- [ ] AUD-T143 — Brak cywilów na zewnątrz nie powoduje błędnego automatycznego zwycięstwa.
- [ ] AUD-T144 — Odizolowany zombie nie blokuje jawnej reguły zakończenia.
- [ ] AUD-T145 — Timeout ma raport i nie jest automatycznie porażką w każdym trybie.
- [ ] AUD-T146 — Nagroda za ten sam wynik jest przyznana tylko raz.
- [ ] AUD-T147 — Sandbox nie zmienia normalnego rankingu.
- [ ] AUD-T148 — Zmiana loadoutu nie kasuje zapisanego planu bez komunikatu.
- [ ] AUD-T149 — Odblokowanie jest zgodne z wersją zasad.
- [ ] AUD-T150 — Reset ustawień nie resetuje progresji.
- [ ] AUD-T151 — Raport wskazuje źródło utrat i bilans.
- [ ] AUD-T152 — Ten sam seed z tym samym planem jest powtarzalny.

## Edytor i mapy społeczności

Powiązanie: EDIT-01/02/03/05/06/07/08/09.

- [ ] AUD-T153 — Niepoprawny wielokąt jest odrzucany przed zapisem.
- [ ] AUD-T154 — Obszar bez populacji jest respektowany przez generator.
- [ ] AUD-T155 — Obszar bez infekcji nie jest wybierany na początkowy wybuch.
- [ ] AUD-T156 — Niewczytany obszar nie jest dostępny podczas etapu.
- [ ] AUD-T157 — Zapis edytora i odczyt zachowują identyczny scenariusz.
- [ ] AUD-T158 — Import danych nie wykonuje kodu ani dowolnych URL.
- [ ] AUD-T159 — Plik ponad limit otrzymuje czytelny błąd bez utraty poprzedniego projektu.
- [ ] AUD-T160 — Biblioteka pozwala skopiować mapę bez zmiany jej źródłowego ID.

## Kooperacja

Powiązanie: NET-01/02/03/04/05/06/07/08.

- [ ] AUD-T161 — Obcy gracz nie może wydawać komend dla cudzego obiektu.
- [ ] AUD-T162 — Koszt premii jest rozliczany wyłącznie właścicielowi.
- [ ] AUD-T163 — Zmiana wspólnej ściany ma jawne uprawnienia.
- [ ] AUD-T164 — Klient nie narzuca serwerowi wyniku walki.
- [ ] AUD-T165 — Niekompatybilna wersja mapy blokuje start z komunikatem.
- [ ] AUD-T166 — Ponowne połączenie zachowuje właścicieli i saldo.
- [ ] AUD-T167 — Uszkodzony transfer mapy jest odrzucany.
- [ ] AUD-T168 — Rozbieżność checksum prowadzi do kontrolowanego odzyskania stanu.

## Wydajność i wydanie

Powiązanie: QA-03/04/05/06/07/08/09/11.

- [x] AUD-T169 — Benchmark ma identyczną mapę, seed i reguły przed oraz po optymalizacji.
- [x] AUD-T170 — Pełna operacja raportuje p50/p95/p99 i maksymalny koszt kroku.
- [ ] AUD-T171 — Otwarcie wielu bram nie powoduje narastającego backlogu bez ostrzeżenia.
- [ ] AUD-T172 — Wyłączenie grafiki nie zmienia checksum.
- [ ] AUD-T173 — Zmiana renderera nie zmienia geometrii kolizji.
- [ ] AUD-T174 — Wyłączenie dźwięku nie wyłącza komunikatu wizualnego.
- [ ] AUD-T175 — Stary zapis pozostaje dostępny po nieudanej migracji.
- [x] AUD-T176 — Testy desktop i telefon przechodzą bez błędów JS.
- [ ] AUD-T177 — Wdrożenie wadliwej wersji jest blokowane przed przełączeniem produkcji.
- [ ] AUD-T178 — Rollback przywraca działającą wersję bez usuwania danych graczy.

## Podsumowanie

178 szczegółowych prób. Pierwsze dwa odtwarzają potwierdzone defekty. Pozostałe wymagają implementacji lub uruchomienia odpowiednich fixture; nie deklarujemy PASS. Wykonanie rozliczać w backlogu i raportach wydania.
