# Pierwszy pionowy wycinek — kontrakt do wdrożenia

To specyfikacja proponowana, nie opis gotowej implementacji. Zakres: jedna mała mapa, jedna operacja. Nie dodawać kampanii, pojazdów ani nowych rodzajów uzbrojenia w tym wycinku.

## Stan ludzi i budynków (BLD-03–09, POP-01–10)

- Wprowadzić stabilny PersonId i rozłączny stan: insideBuilding, outside, protected, inTransport, evacuated, infected, dead. Stan inTransport zarezerwowany do późniejszego etapu, nie może być osiągalny bez rzeczywistej mechaniki transportu.
- Przejście insideBuilding → outside przez poprawne wejście. outside ↔ protected zależnie od ochrony. outside/protected → infected przy kontakcie zgodnym z regułą. evacuated i dead są końcowe.
- Obiekt budynku posiada BuildingId, geometrię, klasyfikację, punkty wejścia, pojemność szacowaną, listę mieszkańców, stan funkcjonalny. Nie mutować geometrii źródła OSM.
- Populację scenariusza rozdzielać deterministycznie wg pojemności. Nadmiar umieszczać w dostępnych punktach zewnętrznych. Nie mnożyć populacji przez liczbę zastosowań budynku.
- Kryterium: suma wszystkich stanów równa populacji początkowej plus jawne dopływy. Wynik pokazuje osobno chronionych, wywiezionych, zainfekowanych i zmarłych; licznik zabitych zombie nie jest licznikiem zabitych cywilów.

## Bezpieczeństwo i intencje (CIV, ZONE, EVAC)

- Rozdzielić integralność obwodu, stan każdego wejścia, obecność zagrożenia i status ochrony. Nie stosować jednego booleana do wszystkich.
- Proponowany model pierwszego wycinka: bramy ręczne pozostają; chroniony to osoba wewnątrz integralnego obwodu bez zombie, gdy wejścia są zamknięte. Otwarcie nie usuwa ludzi z sesji i pozwala im zmienić status, ale nie jest zniszczeniem muru. Automatyczna kontrola przepustowości i wiele wejść są następnym krokiem.
- Cel AI ma typ, źródło, priorytet i warunek porzucenia. Ucieczka przed bezpośrednim zagrożeniem > osiągalne wejście > korytarz > punkt zbiórki > spokojny ruch. Przy równych kosztach wybór stabilny. To wstępna reguła balansu, wymagająca sprawdzenia.
- Po przełamaniu obwodu chronieni wracają do aktywnego AI, bez teleportacji i bez duplikatów. Nie deklarować zwycięstwa tylko dlatego, że poza obwodem nie ma cywilów.
- Korytarz jest obszarem wpływu na intencję, nie ścianą ani teleportem. Koniec korytarza wskazuje osiągalny cel. Jeśli cel znika, usuń intencję lub wybierz alternatywę z wyjaśnieniem diagnostycznym.
- Testy: zamknięcie i ponowne otwarcie bramy, zakażenie w obwodzie, przebicie muru, cel za wodą, obszar bez dostępnego wejścia, dwa przecinające się narzędzia.

## Jeden pełny garnizon (MIL-02, COM-03, COM-08–12)

- Budynek dostarcza stanowisko, garnizon ma własne ID, właściciela, profil uzbrojenia i stan gotowy/oczekuje/przeładowuje/brak zapasów.
- Zasięg, czas i koszt są w konfiguracji gry, nie odtwarzają niezweryfikowanych parametrów oryginału.
- Kolejność: sprawdzenie uprawnień → wybór celu → kontrola zasobu → atak → zmiana stanu → zdarzenie. Przerwanie ochrony zmienia dostęp do zapasów, nie usuwa garnizonu.
- Inspektor pokazuje amunicję, aktualne modyfikatory i przyczynę braku ostrzału. Efekt graficzny nie jest dowodem trafienia.
- Testy: wyczerpanie amunicji, przywrócenie zaopatrzenia, budynek zasłania cel, koniec zasięgu, identyczny replay.

## Sterowanie

| Faza       | Dostępne narzędzia                             | Niedostępne                         |
| ---------- | ---------------------------------------------- | ----------------------------------- |
| Odprawa    | mapa, konfiguracja, cele                       | budowa i aktywna symulacja          |
| Planowanie | strefy, garnizon, korytarz, inspekcja, cofanie | dowodzenie podczas epidemii         |
| Epidemia   | pauza, tempo, sterowanie bramą, inspekcja      | bezpłatne przestawianie konstrukcji |
| Wynik      | raport, ponów plan, nowa operacja              | zmiana zakończonej sesji            |

Na telefonie zakładki, a nie jeden coraz dłuższy pasek. Wybranie obiektu nie może przypadkowo postawić konstrukcji. Wyłączony przycisk ma przyczynę, a podgląd kosztu korzysta z walidacji komendy.

## Definicja gotowości

Zaliczyć INT-01, INT-03, INT-05, INT-11, INT-13, INT-17 i INT-18 w nowej implementacji. Test migracji snapshotu 0.5.0, pełny scenariusz na małej mapie, powtórzenie z planu, Playwright desktop i telefon, pomiary p50/p95/p99 na 650 i 5000 osobach. Zatwierdzić reguły bramy i punktacji przed rozpoczęciem implementacji; nie uznawać tej specyfikacji za gotową mechanikę.
