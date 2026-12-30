# Polices servies par le site

Fichiers tirés de Google Fonts (licence SIL OFL 1.1), réduits avec fontTools pour ne garder que l'utile :

| Fichier | Contenu | Poids |
|---|---|---|
| `plex-arabic-400/500/600.woff2` | IBM Plex Sans Arabic, bloc arabe seulement (U+0600-06FF, U+0750-077F, ZWNJ/ZWJ, LRM/RLM, ﴾﴿) | ~32-34 Ko chacun |
| `plex-sans-latin-400-600.woff2` | IBM Plex Sans variable, axe `wght` réduit à 400-600, sous-ensemble latin | ~32 Ko |

La graisse 700 n'est plus servie : le navigateur prend la 600 (aucun faux gras).
Page arabe : 4 fichiers (~132 Ko). Page française : 1 fichier (~32 Ko), plus l'arabe 400 seulement si du texte arabe est affiché.

Recréer (pip install fonttools brotli) :

```bash
pyftsubset IBMPlexSansArabic-Regular.woff2 --unicodes="U+0600-06FF,U+0750-077F,U+200C-200F,U+FD3E-FD3F" --layout-features='*' --flavor=woff2 --output-file=plex-arabic-400.woff2
fonttools varLib.instancer IBMPlexSans-Variable.woff2 wght=400:600 -o latin.ttf
pyftsubset latin.ttf --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212" --layout-features='*' --flavor=woff2 --output-file=plex-sans-latin-400-600.woff2
```
