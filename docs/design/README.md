# Master Game Design — punkt odniesienia 0.5.0

Audyt 7 grudnia 2026, kod bazowy `44940edf40e88057d35eba2f193ead44fd4dcd31`. Referencja: publicznie udokumentowana wersja Zombies Aren't Real 0.45.1. Brak dostępu do kodu lub własnego testu oryginału. Nie jest to kompletna inwentaryzacja wszystkich zachowań. Statusy oznaczają wstępny audyt kodu, nie certyfikat ukończenia; nie wyliczamy procentu zgodności.

- [S2A-IMPLEMENTATION.md](S2A-IMPLEMENTATION.md) — trwała populacja i odwracalna ochrona.
- [S1F-IMPLEMENTATION.md](S1F-IMPLEMENTATION.md) — interfejs zależny od fazy i inspektor.
- [S1E-IMPLEMENTATION.md](S1E-IMPLEMENTATION.md) — graf przejść, cache i pomiary.
- [S1D-IMPLEMENTATION.md](S1D-IMPLEMENTATION.md) — fazy kroku i końcowa klasyfikacja bezpieczeństwa.
- [S1C-IMPLEMENTATION.md](S1C-IMPLEMENTATION.md) — wspólne reguły i czas symulacji.
- [S1B-IMPLEMENTATION.md](S1B-IMPLEMENTATION.md) — edycja i historia planu.
- [S1A-IMPLEMENTATION.md](S1A-IMPLEMENTATION.md) — pierwsze wykonane poprawki audytu.
- [MEGA-AUDIT.md](MEGA-AUDIT.md) — rozszerzony audyt techniczny, specyfikacja rozgrywki i kryteria przewagi.
- [AUDIT-CHECKS.md](AUDIT-CHECKS.md) — dodatkowy katalog prób akceptacyjnych.
- [MASTER-GAME-DESIGN.md](MASTER-GAME-DESIGN.md) — nadrzędne reguły.
- [BACKLOG.md](BACKLOG.md) — 203 kryteriów, podzielonych na 17 domen.
- [backlog.json](backlog.json) — maszynowo czytelny rejestr.
- [INTERACTIONS.md](INTERACTIONS.md) — przypadki integracyjne.
- [FIRST-SLICE.md](FIRST-SLICE.md) — szczegółowy kontrakt pierwszego pionowego wycinka.
- [ROADMAP.md](ROADMAP.md) — kolejność i bramki wydania.
- [REFERENCE.md](REFERENCE.md) — źródła, poziom dowodu i plan dalszego badania.

Statusy: D = istniejąca implementacja bazowa (nie pełna parytetowa); P = częściowa, wymaga przebudowy; M = brak. D 33, P 26, M 144. Pole path wskazuje moduł bazowy do audytu (nie dowód implementacji brakującej funkcji). Zależności oznaczają minimalne wymagania domeny; każda implementacja musi rozwinąć własne zależności szczegółowe. Źródła przypisane na poziomie domeny, DESIGN oznacza nasze reguły, nie fakt o oryginale.
