# GreenExperts — strona publiczna

Statyczna strona przygotowana dla GitHub Pages i domeny `greenexperts.pl`.
Oferta publiczna jest kierowana do właścicieli domów, wspólnot i małych firm
z Zielonej Góry oraz całego województwa lubuskiego.

CRM pracowników jest utrzymywany osobno, w prywatnym repozytorium
`greenexperts-crm`. Nie publikuj tutaj panelu `app/index.html`, kodu backendu,
baz SQLite, plików WAL/SHM ani plików pracowników. `.gitignore` wyklucza te
pliki z kolejnych publikacji. Strona publiczna korzysta wyłącznie z endpointów
do przyjmowania zgłoszeń i pobierania publicznych cen; nie udostępnia panelu CRM.

Formularz wyceny wysyła zgłoszenia do GreenExperts CRM przez publiczny endpoint
`POST /api/public/leads`. Główny adres to `https://crm.greenexperts.pl`, a adres
Render nie jest automatycznie odpytywany po błędzie wysyłania. Żądania POST nie są
automatycznie ponawiane, ponieważ utrata odpowiedzi nie oznacza, że CRM nie odebrał zgłoszenia.

Po uzyskaniu danych należy uzupełnić w `polityka-prywatnosci.html` i `regulamin.html`
pełny adres działalności, NIP oraz adres e-mail administratora / do reklamacji.
Te same pola występują w wersjach `en/` i `de/`. Numer telefonu jest już uzupełniony.

## Sprawdzanie strony

Testy lokalne, bez dodatkowych zależności: `node --test tests/*.test.cjs`.
Sprawdzają ceny katalogowe, wszystkie publiczne strony, linki, kotwice, mapę witryny,
wersje językowe, składnię skryptów i dane strukturalne artykułów.

Testy w przeglądarce (wymagają Playwright i Microsoft Edge):
`node tests/homepage-browser.cjs` oraz `node tests/content-browser.cjs`.
Ładują stronę wyłącznie lokalnie i przechwytują ruch zewnętrzny — nie tworzą zgłoszeń w CRM.
Zmienna `SITE_SCREENSHOTS` umożliwia zapis zrzutów ekranu z drugiego testu.

Podsumowanie poprawek i spraw pozostawionych do decyzji właściciela:
[audyt strony z 6 grudnia 2026](docs/website-audit-2026-12-06.md).

