# Master Game Design

## Tożsamość

Polski RTS o fikcyjnej epidemii na rzeczywistych mapach Polski. Małe osady są równie ważne jak duże miasta. Celem jest ratowanie ludzi przy ograniczonych środkach, nie wyłącznie eliminacja zombie. Inspiracja zasadami gatunku, własna oprawa i balans.

## Pętla

Wybór mapy → konfiguracja etapu → odprawa z celami i ograniczeniami → planowanie → potwierdzenie i opcjonalna pauza → epidemia z aktywnym dowodzeniem → raport → powtórzenie planu albo następny etap. Każda faza ma własną listę legalnych komend. Zmiana trybu nie tworzy osobnego silnika.

## Reguły nadrzędne (propozycje projektu)

- Osoba zachowuje ID aż do rozliczenia wyniku. Stan chroniony jest odwracalny; wywieziony jest końcowy. Przemiana i mobilizacja to zmiana stanu, nie tworzenie kopii.
- Budynek: dane geograficzne niezmienne; stan operacyjny, pojemność, wejścia, zajętość i funkcje odrębne. Brak danych nie jest podstawą do twierdzenia o faktycznej liczbie mieszkańców.
- Strefa: obwód, wejścia, integralność, zagrożenie, pojemność oraz przynależność budynków to niezależne właściwości. Nie utożsamiać otwartego kontrolowanego wejścia z przerwanym murem; dokładny model kontroli wejścia należy zatwierdzić testami przed wdrożeniem.
- Nawigacja: wspólny kontrakt zapytań dla wszystkich jednostek, profile przechodniości zależne od typu. Geometria stanowi prawdę o kolizjach; raster jest akceleratorem. Nie wprowadzać drugiego zestawu reguł gry dla demo.
- Walka: rejestr broni, wybór celu, zasób amunicji, efekt, rozliczenie i zdarzenie wizualne. Parametry w jednostkach świata i sekundach. Ogień sojuszniczy zależy od trybu, nie od grafiki.
- Ekonomia: każda transakcja jest atomowa, właściciel jawny, cofanie planu odwraca transakcję. Podgląd używa tej samej funkcji wyceny co komenda.
- UI: jedna aktywna intencja narzędzia, jawny stan zaznaczenia, oddzielne panele faz. Nie dodawać przycisku bez realnej komendy, walidacji i informacji o błędzie.
- Wydajność: fixed timestep; kolejność systemów, RNG i ID deterministyczne. Renderowanie, czas rzeczywisty i sieć wyłącznie adapterami. Pomiar przed wyborem WebGL lub workera.
- Zapis: wersjonowane migracje, brak utraty starych zapisów; replay gwarantowany w określonej wersji reguł. Wspólny GameSession dla single i przyszłego co-op.

## Kontrakty systemów

| Domena      | Wejście                         | Wyjście                             |
| ----------- | ------------------------------- | ----------------------------------- |
| World       | Dane źródła i edycje            | Geometria, graf, rewizja            |
| Building    | Geometria, stan, strefa         | Dostępne funkcje, miejsca, premie   |
| Population  | Scenariusz i budynki            | Rejestr osób i bilans               |
| Civilian AI | Zagrożenia, intencje, przejścia | Cel i profil ruchu                  |
| Infection   | Kontakty, czas, seed            | Zmiana stanu osób                   |
| Zone        | Obwód, bramy, zagrożenia        | Ochrona, wejścia, dostępność        |
| Evacuation  | Osoby, cele, pojemność          | Przeniesienie stanu i przepustowość |
| Military    | Komendy i zaopatrzenie          | Intencje ataku i ruchu              |
| Combat      | Broń, cele, czas                | Efekty domenowe                     |
| Progression | Wynik operacji                  | Nagrody i następny etap             |

## Najpilniejsze problemy kodu 0.5.0

1. W surface-movement.ts osoby w zabezpieczonym poligonie natychmiast uzyskują saved, a GameSession usuwa zakończone encje. Nie można odzyskać ich po przełamaniu obwodu. POP-08/09, ZONE-10.
2. GameSession inicjalizuje osoby w pobliżu komórek budynków, nie według przypisanej pojemności. POP-01/02.
3. Dwa warianty systemów ruchu i walki (systems.ts i surface-movement.ts) mogą rozbiegać się w regułach. CORE-05/06.
4. BuildingKind i roles opisują metadane; inspektor nie uruchamia funkcji. BLD-03/09.
5. DefenseKind obejmuje pięć konstrukcji, brak osobnych jednostek wojskowych i amunicji. MIL-01, COM-08.
6. GameSession.dispatch przyjmuje wyłącznie lokalnego gracza. Nie deklarować gotowego multiplayera.
7. Otwarte strefy przy 5000 osobach mają średni tick około 116 ms w krótkim benchmarku z docs/DEFENSE.md. Rozbudowa musi zawierać pomiar p95 i długi scenariusz.

Nie rozszerzać listy uzbrojenia przed uporządkowaniem stanów, komend, stref, populacji i interfejsu. Szczegółowe kryteria: [BACKLOG](BACKLOG.md).
