# ROMAN BAU — Funding Command Center

Instrument intern (PWA) pentru planificarea finantarii unei firme de **Tiefbau / Glasfaserbau (FTTH)** din
Oberösterreich. Interfata este in limba romana, cu termenii oficiali germani pastrati intentionat
(Zuschuss, Kredit, Garantie, Projektstart, NeuFöG, Mietkauf, de-minimis), pentru ca exact acesti termeni
apar in formularele aws / WKO / banca.

## ⚠️ Datele de finantare sunt DEMONSTRATIVE

Toate cele 20 de programe din setul initial au `verified: false` si sunt afisate peste tot cu badge-ul
**DEMO / NEVERIFICAT**. Sumele, procentele si termenele sunt ilustrative si rotunjite — **nu** provin
dintr-o sursa oficiala si nu trebuie folosite ca baza pentru o decizie. Fiecare program trebuie verificat
manual pe `officialUrl` inainte de utilizare.

Aplicatia nu ofera consultanta financiara, fiscala sau juridica.

## Functionalitati

| Pagina | Ce face |
|---|---|
| Dashboard | KPI-uri, alerta **STOP — NU CUMPARA INCA**, termene apropiate, avertismente de lichiditate |
| Profil firma | Date editabile, persistate in IndexedDB; alimenteaza scorurile de relevanta |
| Baza de finantari | Tabel filtrabil/sortabil/cautabil peste toate programele |
| Detaliu finantare | Scor A–X, banner Projektstart, note de-minimis/cumul, checklist documente, sursa |
| Planificator investitii | Compara 10 variante de finantare cu amortizare reala + scor si rationament |
| Simulator Cash Flow | Flux lunar pe 3/6/12/24 luni, 4 scenarii (Optimist/Realist/Conservator/Stress-test) |
| Calculator imprumut | Scadentar complet (Annuitätendarlehen) + comparatie cu creditul bancar |
| Harta finantarilor | Gruparea vizuala: NERAMBURSABIL / CREDIT / GARANTII / CAPITAL PRIVAT / LEASING / FISCAL |
| Pipeline cereri | Kanban cu 10 stari, drag-and-drop pe desktop, sageti pe mobil |
| Documente | Upload de fisiere ca blob-uri in IndexedDB + checklist auto-generat |
| Plan de actiune | Lista ordonata de pasi cu stare/prioritate/termen/responsabil |
| Radar finantari | Surse urmarite, marcare "verificat", jurnal de constatari (flux manual — vezi mai jos) |
| Consilier | Motor determinist care raspunde doar din datele locale |
| Setari & Backup | Tema light/dark, export/import JSON, resetare date |

### Modelul financiar

Calculele sunt functii pure, verificate impotriva valorilor analitice cunoscute:

- **Amortizare**: anuitate standard; 30.000 EUR la 5% pe 5 ani → rata 566,14 EUR, sold final exact 0.
  Cazul 0% dobanda este tratat separat.
- **Cash flow**: veniturile se incaseaza **dupa** termenul de plata, nu cand se factureaza. Un termen de
  60 de zile inseamna zero incasari in lunile 1–2. Termenele care nu sunt multiplu de 30 de zile sunt
  impartite fractionat intre doua luni.
- **Necesar de capital de lucru** = (costuri operationale + serviciul datoriei) × golul de incasare.

### Consilierul nu inventeaza

Este un motor de reguli, nu un LLM. Nu are acces la internet si nu necesita nicio cheie API. Regulile sunt
evaluate in ordinea specificitatii. Daca o intrebare iese din domeniu, sau daca lipsesc datele necesare
(ex. cash flow necompletat), raspunde explicit **NEVERIFICAT** si spune ce lipseste.

### Radar — de ce nu exista polling automat

Aplicatia functioneaza integral offline si nu acceseaza internetul, deci nu poate descoperi singura
programe noi. A afisa rezultate inventate ar fi mai periculos decat lipsa datelor, asa ca fluxul este
manual. Punctul de extensie exista deja:

```ts
// src/features/radar/radarService.ts
export type UpdateChecker = (source: RadarSource) => Promise<UpdateCheckResult>
setUpdateChecker(myRealFetcher) // UI-ul functioneaza fara alte modificari
```

## Rulare

```bash
npm install
npm run dev      # server de dezvoltare
npm run build    # tsc -b && vite build
npm run lint     # oxlint
node scripts/gen-icons.mjs   # regenereaza iconitele PWA
```

## Arhitectura

```
src/
  data/        types.ts, seedFunding.ts, seedOther.ts, db.ts (Dexie + backup/restore)
  features/    funding/ cashflow/ loan/ investment/ advisor/ radar/   ← logica pura
  components/  Layout, navConfig, ui.tsx, format.ts
  pages/       cate un ecran per ruta
  hooks/       useAppData.ts (Dexie live queries, tema, stare online)
  styles/      global.css (design system, variabile CSS, light/dark)
```

**Persistenta**: totul local in IndexedDB (Dexie). Fara server, fara cont, fara transmitere de date.
Backup-ul JSON acopera toate tabelele mai putin fisierele binare din `documents`.

**PWA**: `vite-plugin-pwa` cu service worker `autoUpdate`, app shell precache si pagina `offline.html`.
Paginile vizitate anterior functioneaza offline, iar datele fiind locale raman disponibile.

**Responsive**: mobile-first. Bara de navigare de jos sub 900px, sidebar de la 900px in sus — pragul este
strict pe latime, fara conditii de orientare, ca navigarea sa nu dispara la rotirea tabletei.
