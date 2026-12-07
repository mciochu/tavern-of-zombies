# Roadmapa zależności, nie lista przypadkowych aktualizacji

| Etap | Zakres               | Bramka ukończenia                                                         |
| ---- | -------------------- | ------------------------------------------------------------------------- |
| 00   | Audyt źródeł         | Rejestr dowodów, backlog, lista luk badawczych                            |
| 01   | CORE, UI, QA         | Wspólne reguły i parametry, uporządkowane narzędzia, regresje             |
| 02   | WORLD, BLD, POP      | Jedna osoba ma jedno ID, budynki i wejścia funkcjonują, bilans i migracja |
| 03   | CIV, ZONE, EVAC, INF | Chronieni nie znikają, bramy i korytarze współpracują, powtórki           |
| 04   | MIL, COM             | Garnizon na budynku z amunicją i zaopatrzeniem, wspólny pipeline          |
| 05   | CTRL, DMG            | Aktywne decyzje podczas epidemii, transport i zniszczenia                 |
| 06   | PROG                 | Pełna operacja z odprawą, planem, wynikiem i etapami                      |
| 07   | EDIT                 | Walidowany edytor i biblioteka                                            |
| 08   | NET                  | Dwuosobowa sesja na wspólnym rdzeniu                                      |

Etap oznacza najwcześniejszy moment rozpoczęcia domeny, nie przymus ukończenia każdego wiersza przed następnym. UI i QA są przekrojowe; zadania zależne od późniejszych domen pozostają odroczone. Pierwszy pionowy wycinek: jedna mała mapa, przypisana populacja, działające wejścia, strefa, odwracalna ochrona, jeden korytarz, garnizon z amunicją, raport końcowy. Dopiero po zaliczeniu całego wycinka rozszerzać katalog.

Każde zadanie: ID → specyfikacja i zależności → test przed zmianą → implementacja → testy regresji → weryfikacja UI → dokumentacja i aktualizacja statusu. Wydanie tylko po npm run verify i kontroli migracji. Produkcja pozostaje nietknięta w audycie.

Szczegóły pierwszego wycinka: [FIRST-SLICE.md](FIRST-SLICE.md).
