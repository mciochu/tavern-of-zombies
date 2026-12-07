# Wdrożenie Tavern of Zombies na VPS

Katalog wydań tej gry wskazuje `TAVERN_RELEASE_ROOT`. Stabilny serwer Node słucha na `127.0.0.1:4176`. Wspólna brama wystawia istniejące `/tavern-of-zombies/` na porcie 4173. Serwer odczytuje pliki z `current/dist`. Web Worker jest dołączony do istniejącego bundla, więc lista ścieżek w bramie pozostaje zgodna.

Instalacja na Node 24 wymaga `npm ci` oraz `npx playwright install chromium` z dostępnymi zależnościami systemowymi Chromium. Weryfikacja obejmuje `npm run verify`, w tym testy przeglądarkowe. Na GitHub Actions przeglądarka i jej zależności są instalowane w kroku CI.

- `bash scripts/release-vps.sh prepare` pobiera aktualny main, uruchamia weryfikację w prywatnym katalogu i przygotowuje zestaw plików oznaczony identyfikatorem commita.
- `bash scripts/release-vps.sh deploy` przygotowuje wydanie i przełącza symlink atomowo. Weryfikuje przez bramę zgodność HTML, JS i CSS. Jeśli któryś zasób się różni, przywraca poprzedni symlink.
- `bash scripts/release-vps.sh rollback` przełącza się na zweryfikowane poprzednie wydanie i wstrzymuje automatyczne wdrożenia znacznikiem `paused`. Usuń znacznik, aby wznowić automatyzację.
- `bash scripts/run-vps.sh` uruchamia stabilną kopię `server.mjs` w katalogu wydań. Proces serwuje aktualny symlink bez restartu podczas rutynowych przełączeń. Jeżeli zmienia się mechanizm serwera, zaktualizuj stabilną kopię i zrestartuj wyłącznie proces tej gry.

Na pierwszym uruchomieniu skopiuj zweryfikowany `server.mjs` do katalogu wydań, przygotuj wydanie, ustaw `current` na `releases/<SHA>` i uruchom proces. Utrzymuj osobne logi serwera i aktualizacji. Sprawdź GET /, CSS, JS oraz 404 dla prywatnych plików poprzez bramę. Pliki w katalogach wydań są przechowywane do ręcznego usunięcia.
