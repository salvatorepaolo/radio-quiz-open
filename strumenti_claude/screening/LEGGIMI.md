# Screening mammografico di primo livello (6/12/2026)

28 esami bilaterali in 4 proiezioni (RCC, LCC, RMLO, LMLO), solo mammografia 2D: `caso-scr-001`…`028`.
10 tumori da CMMD (pazienti D2-*, TCIA, CC BY 4.0), 18 normali da EA1141 (IDC, CC BY 4.0). Bozze: `visibile: false`.

Ordine per rifarli:
1. `screening_4viste.py` — scarica/legge le immagini, armonizza (0,094 mm, maschera, 8 bit), scrive i casi.
   Numerazione in `_tcia_grezzi/screening_4viste.json`. `solo=caso-scr-003,...` rifà solo quelli.
2. `traduci_screening.py` — inglese in `cloud/web/lingua/casi/` e `_titoli.json`.
3. `segni_4viste.py` — segno giallo e sede del reperto nei tumori (lettura di Claude, da confermare);
   scrive `segni_en.json`. Dopo una rigenerazione delle traduzioni riapplicare le frasi di `segni_en.json`
   (spiegazione: chiave vecchia + "\n" + frase; nota della vista).
4. `piattaforma-quiz/strumenti/meta_serie.py casi-free`, poi `/tmp/agg_foto.mjs` per la fotografia dei test.

Controlli: `mosaici_casi.py` (mosaici in `_viste/screening/casi`), `_viste/screening/segni/verifica.png`,
`prova_screening.mjs` (sessione nel simulatore, Playwright).

Casi difficili: 001 (asimmetria globale), 022 (piccolo nodulo, sede in MLO incerta), 023 (reperto non riconoscibile:
nessun segno). Sedi in una sola proiezione: 004, 022, 027.

Obsoleti: `cmmd_screening.py`, `revisione_screening.py`, `revisione_en.json`, `dbt_prepara.py`, `dbt_casi.py`.
