# Fonti e licenze del design

`DESIGN.md` è un documento originale del progetto ChatDock, basato sulle
**Apple Human Interface Guidelines** pubbliche e sulle skill `apple-design` e
`claude-liquid-glass` (licenza MIT). Le skill sono installate fuori dal
repository, in `%USERPROFILE%\.config\opencode\skills\`.

## Skill usate

| Skill | Origine | Autore | Licenza |
| --- | --- | --- | --- |
| `apple-design` | https://github.com/dickwu/apple-design-skill | Peilin Wu, © 2026 | MIT |
| `apple-ux-writing` | https://github.com/rshankras/claude-code-apple-skills | Ravishankar, © 2025 | MIT |
| `claude-liquid-glass` | https://github.com/zakisheriff/Claude-Liquid-Glass-Skill | Zaki Sheriff | MIT (dichiarata nel README; nessun file LICENSE nel repository) |

Le regole di token, vetro Liquid Glass, raggi, tipografia e accessibilità di
`src/renderer/src/styles.css` derivano dalla skill `apple-design`; i criteri
di scrittura dell'interfaccia (Title Case, testi brevi, niente gergo) dalla
skill `apple-ux-writing`; l'estensione del vetro al livello funzionale e le
verifiche con trasparenza/movimento ridotti e contrasto maggiore dalla skill
`claude-liquid-glass`. Quest'ultima è pensata per iOS 26 nativo: su Electron
Windows sono stati adattati i principi (vetro solo su navigazione e controlli,
contenuti opachi, tinta solo semantica, fallback opaco) e non le API native
(`glassEffect`, `GlassView`, haptic), che non esistono su desktop.

## Licenza MIT (testo comune alle due skill)

```
MIT License

Copyright (c) 2026 Peilin Wu
Copyright (c) 2025 Ravishankar

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Design precedente

Fino alla versione 1.2.0 `DESIGN.md` conteneva il design **Lamborghini** di
https://github.com/voltagent/awesome-design-md (MIT, Copyright (c) 2026
VoltAgent). Quel testo resta in `docs/ONDATA-4-DESIGN-LAMBORGHINI.md` e nella
cronologia Git.

## Marchi

Apple, iPhone, iPad, Mac, macOS, iOS e gli altri nomi Apple sono marchi di
Apple Inc. ChatDock non è affiliata ad Apple e non usa loghi, font o marchi
Apple: usa il font di sistema e il proprio logo “Fessura di luce”.
