# Benchmark silnika

Pomiar jednowątkowy na VPS-ie Ubuntu 25.04 z 6 vCPU Intel Haswell i Node.js 24.21.0. Każda populacja została uruchomiona z seedem 42 na ośmiu mapach 100 × 100, maksymalnie przez 15 kroków lub do końca scenariusza. Tabela porównuje mediany średnich z ośmiu scenariuszy. Najgorsze p95 pochodzi z pojedynczego scenariusza. Delta sterty zależy od momentu pracy GC. Pomiar obejmuje krótkie scenariusze bez Canvas i nie opisuje ciągłej wydajności mobilnej.

| Jednostki | Średni krok przed (ms) | Średni krok po (ms) | Najgorsze p95 po (ms) | Szczytowa delta sterty po (MiB) |
| --------: | ---------------------: | ------------------: | --------------------: | ------------------------------: |
|       100 |                   0,97 |                0,35 |                  3,55 |                             1,5 |
|      1000 |                   3,23 |                1,88 |                  3,89 |                             7,9 |
|      5000 |                  17,47 |                8,04 |                 22,35 |                            26,0 |
|     10000 |                  36,75 |               16,50 |                 29,90 |                            55,2 |
|     25000 |                 108,42 |               45,99 |                 75,93 |                            73,7 |
|     50000 |                 264,09 |              110,65 |                213,96 |                           112,6 |
|    100000 |                      — |              292,76 |                518,82 |                           160,5 |

Wyniki populacji i liczba wykonanych kroków zgadzają się we wszystkich 48 porównywalnych przypadkach. Wersja bazowa (2cc3871) odrzuca populację 100 000. Po zmianach ta wielkość działa headless i przekracza budżet 125 ms na krok. Przy 50 000 gęstsze scenariusze również przekraczają ten budżet.

Uruchomienie pomiaru: `npm run bench`. Zmienna `BENCH_TICKS` ustala maksymalną liczbę kroków. Surowe wyniki z podziałem na indeksowanie, nawigację, walkę i AI z ruchem znajdują się w [baseline.jsonl](../benchmarks/baseline.jsonl) oraz [engine.jsonl](../benchmarks/engine.jsonl). Test Playwright sprawdza poprawność działania Canvas na komputerze i telefonie. Czas Canvas jest mierzony diagnostycznie przez `?debug=1`.
