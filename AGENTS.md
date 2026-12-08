# Tavern of Zombies

- Uruchamiaj `npm ci` oraz `npm run verify` przed wysłaniem zmian. Projekt wymaga Node.js 24.
- Symulacja działa w trybie headless. Reguły symulacji używają kroku sesji i jej seeda. Przeglądarka, sieć, zegar czasu rzeczywistego i źródła map mają osobne adaptery.
- Zmiany rozgrywki z interfejsu przechodzą przez polecenia `GameSession`. Rendering odczytuje stan i interpoluje pozycje.
- Zachowuj stabilną kolejność systemów, jednostek i komend. Aktualizuj testy seeda, snapshotu i powtórki po zmianie kolejności albo formatu stanu.
- Domyślną ścieżką renderowania jest Canvas 2D. Technologie optymalizacyjne wprowadzaj po pomiarze.
- Weryfikuj istniejący adres z prefiksem `/tavern-of-zombies/` i widok telefonu. Produkcja obejmuje tę grę w katalogu własnej usługi.

- Przed zmianą mechaniki sprawdź docs/design/README.md i przypisz ID z backlogu; aktualizuj kryteria, dowody i status po testach. Nie traktuj projektu referencyjnego jako źródła kodu ani dokładnych parametrów. Uruchom node scripts/check-design.mjs.

- Przy planowaniu większych zmian stosuj docs/design/MEGA-AUDIT.md oraz docs/design/AUDIT-CHECKS.md. Najpierw naprawiaj potwierdzone defekty i realizuj pionowy wycinek; nie oznaczaj propozycji ani planowanych testów jako gotowych.
