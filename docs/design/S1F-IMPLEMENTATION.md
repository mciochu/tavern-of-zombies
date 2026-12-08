# S1F — fazowy interfejs i inspektor (0.5.6)

Baza: f9ccc45bce345ecb32de5b58b671185a19a7d3a3. Zakres AUD-F12, UI-01/02/03/04/08/10/14. D: UI-01, UI-04, UI-10, UI-14 jako działająca podstawa. P: UI-02/03 (brak mechanik budynków, ewakuacji i wsparcia), UI-08 (brak przyszłych bonusów). Nie deklarujemy pełnego parytetu.

## Kontrakty

- Rejestr src/ui/tool-registry.ts definiuje narzędzie, kategorię, legalne fazy, koszt, podpowiedź, skrót i ograniczenie mapy. ToolPanel renderuje tylko bieżącą kategorię, bez pustych kategorii przyszłych mechanik. W przygotowaniu: obrona, strefy i schrony, edycja, dowodzenie, inspekcja. W epidemii: dowodzenie i inspekcja. Na końcu: wynik i inspekcja. Jedno aktywne narzędzie; zmiana kategorii anuluje rozpoczęty obrys i wybiera bezpieczny tryb inspekcji. Domyślne narzędzie nowej sesji: inspekcja. Start epidemii wybiera sterowanie istniejącymi bramami. Skróty budowy działają wyłącznie w planowaniu. Aktualizacja panelu zależy od sygnatury stanu, nie od każdej klatki.
- Inspector wybiera istniejące obiekty po stabilnym ID; kolejność trafień: konstrukcja, obrys budynku, jednostka, strefa, teren. Tolerancja wyboru wynosi 7 pikseli CSS w aktualnej skali mapy. Brak mutacji symulacji przy inspekcji. Dane pochodzą z aktualnego stanu, nie wymyślonych parametrów. Obserwowana jednostka zmienia opis po infekcji; po usunięciu wyświetlany jest brak obiektu. Konstrukcje bez modelu HP nie udają posiadania wytrzymałości. Budynki pozostają klasyfikowane geograficznie, bez symulacji wnętrz. Sterowanie bramą wyłącznie dla własnej konstrukcji i legalnej fazy poprzez GameSession.execute. Wycentrowanie kamery oraz wybór pierwszej istniejącej jednostki danego rodzaju ze statystyk cywilów/zombie nie zmieniają stanu gry.
- Renderer wyświetla obrys wybranej strefy lub budynku, znacznik jednostki/konstrukcji oraz zasięg zaznaczonej obrony. Ikony narzędzi korzystają ze wspólnego rejestru SVG.
- Podgląd pojedynczej konstrukcji i przesunięcia korzysta z istniejących walidatorów domenowych. Komunikat podaje koszt i przewidywane saldo albo powód odrzucenia. Przyciski narzędzi mają przyczyny wyłączenia. Nie deklarujemy jeszcze AUD-T134 (wszystkie przyciski, w tym przyszłe systemy) ani AUD-T132 (bonusy).
- Escape zamyka panel operacji, edytor planu, aktywne narzędzie, inspektor lub otwiera menu w tej kolejności. Menu modalne korzysta z natywnego dialogu. Nowy plan wymaga potwierdzenia przy istniejących konstrukcjach lub poza planowaniem. Istniejące zapisy i reguły symulacji pozostają bez zmian.
- Stała wysokość wierszy statusu i podpowiedzi zapobiega zmianie geometrii obszaru mapy przy zmianie kategorii. Kategorie przewijane we własnym wierszu, bez przewijania całej strony. Na telefonie poziomym kategorie i akcje zajmują jeden rząd, panele mają ograniczoną wysokość i własny scroll. Nie zmieniano grafiki świata.

## Dowody

test/ui-s1f.test.js: 5 nowych prób rejestru narzędzi, niemutującej inspekcji, uprawnień bramy, tożsamości jednostki i opisu budynku. test/browser.mjs: 1440×900, 390×844, 844×390; inspekcja posterunku bez zmiany budżetu, wybór cywila ze statystyk, zmiana kategorii i fazy, zablokowany skrót budowania, gest pinch w obu orientacjach telefonu, widoczność zatwierdzenia i anulowania obrysu, ESC, poprzednie testy edycji planu, mapy, grafiki, zapisu i odczytu. AUD-T128/133/135/136/137/138/139/176 mają pokrycie w istniejącym zakresie. Testy są automatyczne w Chromium z emulacją dotyku, nie na fizycznych telefonach. Nie przeprowadzono odrębnej ręcznej oceny wyglądu wszystkich ekranów.

## Otwarte zadania

Pełne kategorie budynków, ewakuacji i wsparcia dopiero wraz z ich domeną. Nie wprowadzano grupowego zaznaczania, obracania kamery, konfigurowalnych skrótów, samouczka ani prawdziwego raportu końcowego z historią osób. Wybór ze statystyk dotyczy aktywnych jednostek (terminalne osoby nadal usuwane przez silnik). Częściowo otwarte pozostają CORE-05, WORLD-10, UI-02/03/08 i optymalizacja dużych populacji. S1 zakończony jako seria bazowych wycinków, nie wszystkie wymagania S1.

Następny etap S2: trwała populacja, funkcjonalne budynki, rozdzielenie ochrony od ewakuacji i bilans osób. Nie przypisywać fikcyjnych funkcji obiektom na podstawie samego znacznika mapy.
