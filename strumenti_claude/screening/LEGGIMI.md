# Screening mammografico di primo livello (6/12/2026)

62 esami bilaterali in 4 proiezioni (RCC, LCC, RMLO, LMLO), solo mammografia 2D: `caso-scr-001`…`062`.
24 tumori da CMMD (pazienti D2-*, TCIA, CC BY 4.0), 38 normali da EA1141 (IDC, CC BY 4.0). Visibili tranne 054
(sembrano protesi). 001-028 il 6/12 pomeriggio; 029-062 il 6/12 sera («aggiungi altri casi»), grezzi su
`/Volumes/Disco_dati/_tcia_grezzi_screening` (Caloggero pieno): `cmmd/scarica.py`, `ea1141/scarica.py`, `ea1141/selezione2.csv`.
Scelta dei tumori: `candidati_cmmd.py` (mosaici in `_viste/screening/candidati`).

Ordine per rifarli:
1. `screening_4viste.py` — scarica/legge le immagini, armonizza (0,094 mm, maschera, 8 bit), scrive i casi.
   Numerazione in `_tcia_grezzi/screening_4viste.json`. `solo=caso-scr-003,...` rifà solo quelli.
2. `traduci_screening.py` — inglese in `cloud/web/lingua/casi/` e `_titoli.json`.
3. `segni_4viste.py` (001-028) e `segni_4viste_2.py` (029-062, coordinate lette sulle immagini allineate) — segno giallo e sede del reperto nei tumori (lettura di Claude, da confermare);
   scrivono `segni_en.json` e `segni_en_2.json`, che `traduci_screening.py` rilegge (lanciarlo dopo i segni).
4. `allinea_4viste.py` — ritaglio sul profilo della mammella, parete toracica al centro, capezzoli alla stessa altezza,
   tela comune per coppia (CC, MLO); ricalcola il segno. Gira sul Mac (scipy). Raddrizza gli esami specchiati (parete toracica dal lato sbagliato). Poi nomi nuovi alle immagini (`_00001.dcm`) per la cache.
5. `piattaforma-quiz/strumenti/meta_serie.py casi-free`, poi `agg_foto.mjs` per la fotografia dei test (da `cloud/test`: `node …/agg_foto.mjs $PWD`).

Controlli: `mosaici_casi.py` (mosaici in `_viste/screening/casi`), `_viste/screening/segni/verifica.png`,
`prova_screening.mjs` (sessione nel simulatore, Playwright).

Casi difficili: 001 (asimmetria globale), 022 (piccolo nodulo, sede in MLO incerta), 023 (reperto non riconoscibile:
nessun segno). Sedi in una sola proiezione: 004, 022, 027.

Obsoleti: `cmmd_screening.py`, `revisione_screening.py`, `revisione_en.json`, `dbt_prepara.py`, `dbt_casi.py`.
