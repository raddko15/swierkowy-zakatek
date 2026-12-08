# Solskiego Park – prototyp strony (v1.1)

Statyczny prototyp strony osiedla 10 domów w zabudowie bliźniaczej przy ul. Solskiego w Tarnowie. Czysty HTML/CSS/JS, bez zależności. PHP (8.x) potrzebne tylko do formularza (`send.php`) i panelu statusów (`admin.php`).

Uruchomienie lokalne: `python3 -m http.server` w katalogu repozytorium i otwarcie http://localhost:8000.

Wizualizacje mają charakter poglądowy.

## Statusy i ceny domów

Strona przy każdym wejściu czyta `data/units.json` (status `available` / `reserved` / `sold` i cenę każdego domu). Gdy pliku nie da się pobrać, używa wartości zapasowych z tablicy `RAW` w `assets/js/main.js`.

Plik zmienia panel **`admin.php`** (jedno hasło, bez kont):

1. Wgraj na serwer całą zawartość repozytorium. Katalog `data/` musi być zapisywalny dla PHP (na typowym hostingu jest od razu).
2. Otwórz `https://twoja-domena.pl/admin.php`, wpisz wybrane hasło – strona pokaże jego skrót (hash). Nic nie zapisuje.
3. Na serwerze skopiuj `private/config.example.php` jako `private/config.php` i wklej skrót przy `password_hash`.
4. Odśwież `admin.php` i zaloguj się. Zmiana hasła: usuń skrót z `config.php` (pusty `''`), wygeneruj nowy i wklej.

Zabezpieczenia: hasło tylko jako hash (`password_hash`), sesja w ciasteczku HttpOnly/SameSite (pamiętana 30 dni), token CSRF, po 5 błędnych hasłach blokada IP na 15 minut. Katalog `private/` jest zablokowany przez `.htaccess` – sprawdź po wgraniu, że `https://twoja-domena.pl/private/config.example.php` zwraca 403.

**Uwaga przy aktualizacji strony na serwerze:** nie nadpisuj `data/units.json` ani katalogu `private/` – w pliku na serwerze są aktualne statusy ustawione przez klienta, a wersja z repozytorium ma tylko wartości startowe. Wgrywaj tylko zmienione pliki (HTML/CSS/JS/obrazy).

`private/config.php` i `private/attempts.php` nie trafiają do gita (`.gitignore`). Na GitHub Pages panel nie działa (brak PHP), ale strona czyta `data/units.json` z repozytorium.
