# Strona GreenExperts — aktualizacja z 6 grudnia 2026

## Strona główna

- Dodano wycenę samego magazynu energii, bez doliczania PV i pompy ciepła.
- Ceny pozostały zgodne z istniejącym katalogiem; wynik jest wyceną orientacyjną, nie obietnicą dotacji ani oszczędności.
- Formularz pokazuje tylko pola potrzebne do wybranej usługi i sprawdza poprawność danych technicznych przed kolejnym krokiem.
- Zmiana zakresu lub parametrów usuwa nieaktualną cenę przeniesioną z kalkulatora.
- Brak dostępu do pamięci przeglądarki nie blokuje formularza.
- Wysyłka ma limit czasu i nie ponawia automatycznie żądania POST do drugiego serwera.
- Poprawiono obsługę menu, opisy kontrolek, widoczny fokus, przejście do treści i ograniczenie animacji.

## Blog

- Dodano dwa poradniki: pompa ciepła zimą oraz magazyn energii a zasilanie awaryjne.
- Każdy materiał ma wersję polską, angielską i niemiecką, źródła, datę publikacji i dane strukturalne.
- Artykuł o dotacjach dostał wyraźną aktualizację PME2. Zachowano pierwotną datę lipcowego opisu PME1/KPO i jego archiwalny charakter.
- Odświeżono zajawki na stronie głównej, listy artykułów i mapę witryny.
- Poprawiono proporcje zdjęć w artykułach na telefonie oraz nagłówki paneli bocznych i źródeł.

## Do uzupełnienia przez właściciela

1. Polityka prywatności i regulamin wciąż nie zawierają pełnego adresu działalności, NIP oraz adresu e-mail do kontaktu i reklamacji. Nie wpisano danych bez potwierdzenia. Dotyczy wszystkich wersji językowych.
2. W publicznym repozytorium znajdują się pliki `crm.db`, `crm_erp.db-shm`, `crm_erp.db-wal`, stary kod CRM i pliki pamięci podręcznej Pythona. Zidentyfikowano wyłącznie nazwy i metadane; zawartości baz nie odczytywano. Nie ustalono, czy zawierają dane osobowe, ani czy są dostępne przez domenę strony.
3. Zgodnie z decyzją właściciela plików tych nie usunięto. Zalecana jest osobna kontrola zakresu publikacji, zawartości baz przez uprawnioną osobę oraz historii GitHub. Usunięcie plików tylko z bieżącej wersji nie usuwa ich z historii. Ewentualna ocena naruszenia danych i zmiana ujawnionych sekretów wymagają odrębnych ustaleń.

## Weryfikacja

Testy statyczne obejmują 39 publicznych stron HTML. Scenariusze przeglądarkowe sprawdzają wersje mobilne i komputerowe oraz języki PL/EN/DE. Wszystkie zewnętrzne żądania w tych testach są przechwytywane; nie wysłano rzeczywistych zapytań klientów.

Poprawki przygotowano na osobnej gałęzi. Samo przygotowanie zmian nie oznacza wdrożenia na produkcję ani sprawdzenia rzeczywistego odbioru zgłoszenia przez CRM.
