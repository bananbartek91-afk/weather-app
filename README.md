# Weather App

## Jak udostępnić stronę publicznie

Ta wersja jest gotowa do wdrożenia na publicznym hostingu, takim jak Render, Vercel lub Netlify.

### Automatyczne aktualizacje po zmianach
1. Wgraj projekt na GitHub.
2. W Render utwórz Web Service i połącz repozytorium.
3. W ustawieniach serwisu dodaj secret o nazwie `RENDER_HOOK_URL`.
4. Po każdym pushu na `main` GitHub automatycznie uruchomi wdrożenie.
5. Nie musisz już ręcznie publikować strony po każdej aktualizacji.

### Start komendy
```bash
npm start
```

## Uruchomienie lokalne

1. Otwórz terminal w folderze projektu:

```powershell
cd C:\Users\banan\weather-app
```

2. Uruchom serwer:

```powershell
node server.js
```

3. Otwórz w przeglądarce:

```text
http://localhost:5500/
```
