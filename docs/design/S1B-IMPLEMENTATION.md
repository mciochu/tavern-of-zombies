# S1B — spójna edycja planu (0.5.2)

Baza: afabae44a643728fd59088a1ae2183db95395945. Zakres CORE-10, ZONE-11, UI-05/06/07/17. Implementacja bazowa (D), nie pełny parytet. Pozostałe wymagania S1 pozostają otwarte.

## Sterowanie

Edytuj plan otwiera kontekstowy panel: Przesuń (obiekt, następnie nowa pozycja), Edytuj strefę (wybór obwodu, najbliższy wierzchołek, nowa pozycja lub dodanie/usunięcie wierzchołka, zatwierdzenie), Usuń strefę (cały obwód z potwierdzeniem), Cofnij, Ponów, Wyczyść plan. Ctrl+Z/Ctrl+Y lub Ctrl+Shift+Z. Escape anuluje aktywną edycję. Przycisk Ponów plan odtwarza zatwierdzone przygotowania z historii komend i tego samego seeda; Nowy plan rozpoczyna pustą sesję. Powtórzenie nie nadpisuje zapisu i wymaga potwierdzenia.

## Kontrakty

- Przesunięcie pojedynczej konstrukcji zachowuje ID, właściciela, HP i stan bramy. Nie zmienia ceny. Segmenty strefy można zmieniać tylko w ramach edycji całego obwodu. Zmiana pozycji nie przenosi osoby stojącej w miejscu docelowym zamkniętej bramy lub muru.
- Edycja poligonu: 3–12 wierzchołków, pełna ponowna walidacja, ignorowanie własnych starych segmentów, uwzględnienie pozostałych przeszkód. Koszt netto = nowy koszt minus koszt zachowanych starych elementów przed zmianą. Zatwierdzenie jest atomowe. ID strefy, bramy i niezmienionych segmentów pozostają; nowe segmenty mają nowe ID. Przesunięta brama jest otwarta, niezmieniona zachowuje stan. Wydłużenie obwodu nie tworzy drugiej bramy. Współdzielone ściany, zagnieżdżanie i dowolny wybór boku bramy pozostają późniejszymi zadaniami.
- PlanHistory ma maks. 32 operacje cofania/ponawiania. Stan obejmuje geometrię, budżet i pozycje jednostek w starej ścieżce rastrowej (budowa mogła je przesuwać). Liczniki ID i rewizja topologii nie cofają się; ponowienie przywraca ten sam obiekt, nowa gałąź nie wykorzystuje porzuconych ID. Nieudana operacja nie usuwa redo. Start epidemii kończy edycję i czyści stos historii.
- Snapshot v1 rozszerzony o opcjonalne planHistory. Dawne zapisy bez pola są nadal obsługiwane, lecz nie mają poprzedniego stosu undo. Walidacja każdego zapisanego kadru sprawdza saldo, ID, referencje, geometrię i pozycje rastrowe. Zachowana historia komend umożliwia deterministyczne powtórki nowej wersji. Odczyt dużych historii może kosztować więcej pamięci; nie przeprowadzono stress testu 100 tys. osób.
- Refund All zwraca koszt istniejących konstrukcji, usuwa obwody, zachowuje mapę, populację, zapis i ustawienia; cofnięcie przywraca plan. Nie odtwarza pierwotnych pozycji osób przesuniętych przez dawne raster-place (Undo konkretnej budowy odtwarza). Nowy plan jest odrębną akcją.
- Ponów plan wykorzystuje oryginalną mapę i komendy sprzed startu; nie przenosi szkód ani aktualnego RNG epidemii. Stare zapisy z niepełną lub niezgodną historią mogą nie dać się odtworzyć — komunikat, bez zastąpienia bieżącej sesji. Nie deklarujemy identycznych sum kontrolnych starych wersji.

## Dowody

test/plan-edit.test.js: 11 nowych testów, m.in. przesunięcie, zamknięta brama, cofnięcie po zapisie, rozgałęzienie historii, edycja strefy, zwrot, błędna historia, limit, ponowienie planu i zmiana liczby wierzchołków oraz unieważnianie cache terenu. test/browser.mjs: desktop i telefon, zwrot i cofnięcie, przeniesienie obiektu i edycja obwodu na desktopie. Statusy AUD-T004/005/008/129/130/142 potwierdzone testami tej i wcześniejszej wersji. AUD-T131 pozostaje otwarty do pełnej weryfikacji profilu/progresji.

## Następny etap

S1C: CORE-05/06, ujednolicenie reguł symulacji i czasu. S1D: kolejność rozliczeń i AUD-F05. S1E: nawigacja. S1F: fazowy UI. Nie zamykać całego S1.
