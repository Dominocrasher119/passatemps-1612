# El passatemps de la cutxi

Mots encreuats personalitzats per al dia 16 del calendari d'Advent.
HTML, CSS i JavaScript sense dependències: no cal compilar res, només obrir `index.html`.

## Fitxers

| Fitxer | Què hi ha |
|---|---|
| `index.html` | Estructura de les pantalles (benvinguda, joc, carta final) |
| `styles.css` | Tot l'aspecte visual (paper, llibreta, graella, animacions) |
| `script.js` | Lògica del joc. **A dalt de tot hi ha l'objecte `CONFIG`** amb preguntes, respostes, pistes i missatges |
| `assets/fonts/` | Tipografies manuscrites (Caveat i Patrick Hand, llicència OFL) allotjades localment |
| `.nojekyll` | Perquè GitHub Pages serveixi els fitxers tal qual |

## Canviar preguntes o missatges

Edita `CONFIG` al principi de `script.js`. La paraula secreta surt automàticament de la
primera lletra de cada resposta. Si canvies la llargada de les respostes, el progrés
desat anteriorment es descarta sol (per no barrejar partides).

El progrés es desa al `localStorage` del navegador amb la clau `passatemps-1612-v1`.
Per provar-ho des de zero: botó «Tornar a començar» (al peu de la pàgina) o obrir la web en una finestra privada.

## Publicar a GitHub Pages

1. Crea un repositori nou a GitHub anomenat `passatemps-1612` (ha de ser **públic** si el teu compte és gratuït).
2. Des d'aquesta carpeta:
   ```bash
   git init -b main
   git add .
   git commit -m "Passatemps del dia 16"
   git remote add origin https://github.com/EL-TEU-USUARI/passatemps-1612.git
   git push -u origin main
   ```
3. Al repositori: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   branca `main`, carpeta `/ (root)` → **Save**.
4. En un o dos minuts la web serà a `https://EL-TEU-USUARI.github.io/passatemps-1612/`.

La pàgina porta `<meta name="robots" content="noindex, nofollow">`, però continua sent
accessible per a qualsevol que tingui l'enllaç.
