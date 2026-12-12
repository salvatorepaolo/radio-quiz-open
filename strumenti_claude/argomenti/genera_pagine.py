# genera le pagine per argomento di radio-quiz.it (statiche, indicizzabili)
import json, html
CSS = """:root{--sf:#fff;--txt:#1d2430;--muto:#5b6575;--bord:#d9dee6;--acc:#1f5fbf;--riga:#f4f6f9}
@media (prefers-color-scheme:dark){:root{--sf:#12161d;--txt:#e6e9ee;--muto:#9aa4b2;--bord:#2b3340;--acc:#6ea2ff;--riga:#1a2029}}
*{box-sizing:border-box}body{margin:0;background:var(--sf);color:var(--txt);font:17px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:860px;margin:0 auto;padding:20px 16px 48px}nav.briciole{font-size:.9rem;color:var(--muto);margin-bottom:10px}
header{display:flex;align-items:center;gap:12px;margin-bottom:6px}header img{width:44px;height:44px}
h1{font-size:1.65rem;line-height:1.25;margin:0}h2{font-size:1.2rem;margin:30px 0 8px;color:var(--acc)}h3{font-size:1.02rem;margin:18px 0 4px}
a{color:var(--acc)}.muto{color:var(--muto)}.sommario{font-size:1.05rem}
.tab{width:100%;border-collapse:collapse;font-size:.95rem;margin:8px 0}.tab th,.tab td{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid var(--bord)}
.tab th{background:var(--riga);font-weight:600}.scorri{overflow-x:auto}.cod{white-space:nowrap;font-weight:700}
.nota{border-left:3px solid var(--acc);background:var(--riga);padding:10px 14px;border-radius:6px;margin:14px 0}
.prova{background:var(--riga);border:1px solid var(--bord);border-radius:12px;padding:16px 18px;margin:28px 0}
.prova a.btn{display:inline-block;background:#1f5fbf;color:#fff;text-decoration:none;font-weight:600;padding:10px 18px;border-radius:22px;margin-top:6px}
ul{padding-left:22px}li{margin:3px 0}footer{margin-top:36px;font-size:.88rem;color:var(--muto);border-top:1px solid var(--bord);padding-top:12px}
.eroe{background:radial-gradient(700px 360px at 85% 15%,rgba(56,189,248,.22),transparent 60%),radial-gradient(500px 300px at 0% 100%,rgba(122,92,255,.18),transparent 60%),linear-gradient(135deg,#05080f,#0c1628);color:#e8eef6;border-bottom:1px solid #1d2a3d}
.eroe-in{max-width:860px;margin:0 auto;padding:22px 16px 34px}
.eroe nav.briciole{color:#9fb0c4;margin-bottom:18px}.eroe nav.briciole a{color:#7dd3fc}
.eroe .eroe-kicker{margin:0 0 8px;color:#7dd3fc;font-size:.78rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
.eroe header{margin:0}.eroe header img{width:48px;height:48px;filter:drop-shadow(0 6px 18px rgba(56,189,248,.35))}
.eroe h1{color:#fff;font-size:clamp(1.7rem,3.6vw,2.5rem);letter-spacing:-.025em;line-height:1.12}
main{padding-top:26px}
h2{position:relative}h2::before{content:"";display:block;width:30px;height:3px;border-radius:3px;background:#38bdf8;margin-bottom:8px}
.prova{border-color:#1d2a3d;background:linear-gradient(135deg,#05080f,#0c1628);color:#e8eef6}
.prova .muto{color:#9fb0c4}.prova a{color:#7dd3fc}
.prova a.btn{background:#38bdf8;color:#04111f;border-radius:12px;box-shadow:0 8px 24px rgba(56,189,248,.35)}"""

def pagina(slug, titolo, descr, h1, corpo, oggi="2026-11-26", altre=()):
    url = f"https://radio-quiz.it/argomenti/{slug}.html"
    ld = {"@context":"https://schema.org","@type":"LearningResource","name":h1,"description":descr,"url":url,
          "inLanguage":"it","learningResourceType":"Scheda di ripasso","educationalLevel":"Medici specializzandi, studenti di medicina, medici di altre specialità e tecnici di radiologia",
          "audience":{"@type":"EducationalAudience","educationalRole":"student"},"isAccessibleForFree":True,"dateModified":oggi,
          "license":"https://creativecommons.org/licenses/by-sa/4.0/","publisher":{"@type":"Organization","name":"Quiz Radiologia","url":"https://radio-quiz.it/","logo":"https://radio-quiz.it/client/icona-512.png"}}
    altre_html = " · ".join(f'<a href="{s}.html">{html.escape(t)}</a>' for s, t in altre)
    return f"""<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(titolo)}</title>
<meta name="description" content="{html.escape(descr)}">
<link rel="canonical" href="{url}">
<link rel="icon" href="/logo.svg">
<meta property="og:type" content="article"><meta property="og:site_name" content="Quiz Radiologia"><meta property="og:locale" content="it_IT">
<meta property="og:url" content="{url}"><meta property="og:title" content="{html.escape(h1)}"><meta property="og:description" content="{html.escape(descr)}">
<meta property="og:image" content="https://radio-quiz.it/img/condivisione.jpg"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>{CSS}</style>
</head>
<body>
<div class="eroe"><div class="eroe-in">
<nav class="briciole"><a href="/">Quiz Radiologia</a> › <a href="/argomenti/">Argomenti</a></nav>
<p class="eroe-kicker">Scheda di ripasso · radiologia</p>
<header><img src="/logo.svg" alt=""><h1>{html.escape(h1)}</h1></header>
</div></div>
<main>
{corpo}
<p class="muto">Altri argomenti: {altre_html} · <a href="/argomenti/">tutti</a></p>
<footer>
<p>Scheda di ripasso a scopo <b>esclusivamente didattico</b>: non è un dispositivo medico e non sostituisce linee guida, testi di riferimento e giudizio clinico. Testo preparato con l'aiuto dell'intelligenza artificiale, <b>non ancora rivisto da un medico radiologo</b>: segnala errori a <a href="mailto:info@radio-quiz.it">info@radio-quiz.it</a>. Aggiornata il {oggi[8:10]}/{oggi[5:7]}/{oggi[:4]}.</p>
<p>© 2026 Quiz Radiologia · testi con licenza <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it">CC BY-SA 4.0</a> · <a href="/licenze.html">Licenze e crediti</a> · <a href="https://github.com/salvatorepaolo/radio-quiz-open">Codice sorgente</a></p>
</footer>
</main>
</body>
</html>
"""

def prova(testo, n, titolo_perc):
    return f"""<div class="prova"><b>Mettiti alla prova su casi reali.</b> {testo}<br>
<span class="muto">Percorso «{html.escape(titolo_perc)}»: {n} casi con immagini DICOM anonime da archivi pubblici, visualizzatore nel browser, test d'ingresso e attestato finale. Gratuito.</span><br>
<a class="btn" href="/#/allenamento">Apri i percorsi su radio-quiz.it</a></div>"""

PAG = {}
# ------------------------------------------------------------------ BI-RADS
PAG["bi-rads"] = dict(
 titolo="BI-RADS: categorie da 0 a 6, densità mammaria e lessico — Quiz Radiologia",
 descr="BI-RADS spiegato per specializzandi: categorie 0–6 con rischio di malignità e condotta, densità ACR A–D, lessico di masse, calcificazioni, asimmetrie e distorsioni. Con casi reali per esercitarsi.",
 h1="BI-RADS in mammografia ed ecografia: categorie, densità e lessico",
 corpo=f"""<p class="sommario">Il <b>BI-RADS</b> (Breast Imaging Reporting and Data System, American College of Radiology, <b>versione 2025</b>, che estende la 5ª edizione del 2013) uniforma il referto della mammella: un lessico comune per descrivere i reperti, una <b>categoria finale</b> che dice quanto è probabile un tumore e che cosa fare, e la <b>densità</b> del seno. Qui il ripasso essenziale, poi i casi su cui allenarsi.</p>

<h2>Le categorie BI-RADS</h2>
<div class="scorri"><table class="tab">
<thead><tr><th>Categoria</th><th>Significato</th><th>Probabilità di tumore</th><th>Condotta</th></tr></thead>
<tbody>
<tr><td class="cod">0</td><td>Incompleto. Dalla v2025 è di due tipi: «servono altre indagini di imaging» oppure «servono gli esami precedenti per il confronto»</td><td>—</td><td>Proiezioni aggiuntive, ecografia; oppure recupero dei precedenti</td></tr>
<tr><td class="cod">1</td><td>Negativo</td><td>praticamente 0%</td><td>Screening di routine</td></tr>
<tr><td class="cod">2</td><td>Reperto benigno (cisti semplice, linfonodo intramammario, calcificazioni tipicamente benigne, fibroadenoma calcifico)</td><td>praticamente 0%</td><td>Screening di routine</td></tr>
<tr><td class="cod">3</td><td>Probabilmente benigno</td><td>&gt; 0% e ≤ 2%</td><td>Controllo a breve (di solito a 6 mesi), poi per 2–3 anni</td></tr>
<tr><td class="cod">4</td><td>Sospetto: 4A bassa (&gt; 2–10%), 4B moderata (&gt; 10–50%), 4C alta (&gt; 50% e &lt; 95%)</td><td>&gt; 2% e &lt; 95%</td><td>Biopsia</td></tr>
<tr><td class="cod">5</td><td>Altamente suggestivo di malignità</td><td>≥ 95%</td><td>Biopsia</td></tr>
<tr><td class="cod">6</td><td>Tumore già dimostrato con biopsia, prima della terapia definitiva (dalla v2025 anche reperti vicini entro 2 cm che non cambiano l'intervento)</td><td>—</td><td>Follow-up clinico con chirurgo o oncologo e terapia locale definitiva (di solito chirurgica) quando appropriata</td></tr>
</tbody></table></div>
<div class="nota">La categoria 3 si usa per reperti con caratteristiche precise, visti a una prima valutazione completa: tipicamente una massa ovale circoscritta non calcificata, un'asimmetria focale o un gruppo di calcificazioni rotonde (le «puntiformi» della 5ª edizione). Non è una categoria «di dubbio»: se il reperto non convince, è 4.</div>

<h2>Densità mammaria (ACR)</h2>
<ul>
<li><b>A</b> – quasi completamente adiposa;</li>
<li><b>B</b> – aree sparse di tessuto fibroghiandolare;</li>
<li><b>C</b> – eterogeneamente densa, che può nascondere piccole masse;</li>
<li><b>D</b> – estremamente densa: la sensibilità della mammografia si riduce.</li>
</ul>
<p>Le categorie C e D si dicono «seno denso»; nel referto la densità va sempre indicata perché cambia l'affidabilità dell'esame e può portare a esami integrativi (ecografia, tomosintesi, RM secondo il rischio).</p>

<h2>Il lessico mammografico</h2>
<h3>Masse</h3>
<p>Una massa si vede in due proiezioni; con la tomosintesi (v2025) basta una sola proiezione. <b>Forma</b>: ovale, rotonda, lobulata (torna nella v2025, al posto di «lobulare»), irregolare. <b>Margini</b>: circoscritti oppure non circoscritti: oscurati, indistinti, spiculati. Dalla v2025 il margine «microlobulato» non c'è più in mammografia: quei reperti si descrivono come indistinti. <b>Densità</b> rispetto al tessuto: alta, uguale, bassa, a contenuto adiposo. Una massa irregolare con margini spiculati o indistinti è il quadro più sospetto; una massa a contenuto adiposo è benigna.</p>
<h3>Calcificazioni</h3>
<p><b>Tipicamente benigne</b> (termini v2025): cutanee, vascolari (associate al rischio cardiovascolare), <b>grossolane</b> (comprende le «a popcorn» e le distrofiche), a bastoncello (secretorie), rotonde (comprende le puntiformi), a guscio, <b>stratificate</b> (il vecchio «latte di calcio», a menisco nella proiezione laterale), su suture.<br>
<b>Morfologia sospetta</b>, in ordine crescente: amorfe, grossolane eterogenee, fini pleomorfe, <b>fini lineari o lineari ramificate</b>.<br>
<b>Distribuzione</b>: diffusa, regionale, raggruppata, <b>lineare</b>, <b>segmentaria</b> (queste due fanno pensare a una crescita lungo un dotto).</p>
<p><b>Linfonodi</b>: dalla v2025 intramammari e ascellari sono un unico reperto. Nuovi reperti tipicamente benigni: <b>dotti dilatati multipli</b> (un dotto dilatato solitario può essere benigno nella donna asintomatica senza altri segni sospetti).</p>
<h3>Altri reperti</h3>
<p><b>Asimmetria</b> (vista in una sola proiezione, spesso sovrapposizione), <b>asimmetria globale</b>, e <b>focale</b>. L'«asimmetria in evoluzione» della 5ª edizione non c'è più nella v2025: un'asimmetria nuova o cresciuta resta comunque sospetta e va studiata. <b>Distorsione architetturale</b> senza massa visibile: se non c'è una cicatrice chirurgica, va studiata (tomosintesi, biopsia). <b>Reperti secondari</b> (v2025, prima «caratteristiche associate»): distorsione architetturale, calcificazioni e adenopatia ascellare associate a un reperto, retrazione della cute o del capezzolo, ispessimento cutaneo.</p>

<h2>BI-RADS in ecografia</h2>
<p>Per le masse si descrivono <b>forma</b>, <b>orientamento</b> (parallelo alla cute o non parallelo, cioè «più alto che largo», sospetto), <b>margini</b> (circoscritti o non circoscritti: indistinti, angolati, microlobulati, spiculati; in ecografia il «microlobulato» resta), <b>ecostruttura</b> e <b>caratteristiche posteriori</b> (rinforzo, ombra, misto). Vascolarizzazione v2025: «avascolare» e «vascolarizzazione periferica». Nuovo nella v2025 la <b>lesione non massa</b>. Nel referto: lato, ora come guardando la paziente e distanza dal capezzolo. Una cisti semplice anecogena con rinforzo posteriore è BI-RADS 2.</p>

<h2>Errori frequenti</h2>
<ul>
<li>Dare la categoria al singolo reperto e non all'esame: la categoria finale è quella del reperto più preoccupante.</li>
<li>Usare il 3 per reperti trovati allo screening senza averli prima studiati (prima si assegna 0, poi si completa).</li>
<li>Dimenticare il confronto con gli esami precedenti: un reperto stabile da anni cambia la categoria.</li>
<li>Usare ancora i termini della 5ª edizione (microlobulato in mammografia, asimmetria in evoluzione, latte di calcio): nella v2025 sono indistinto, asimmetria (nuova o cresciuta), stratificate.</li>
<li>Non correlare mammografia ed ecografia: la massa deve essere la stessa per sede, dimensione e forma.</li>
</ul>
<p class="muto">Fonti: American College of Radiology, ACR BI-RADS® v2025 Manual, 2025; Minichetti P. et al., BI-RADS v2025: key updates and implications for breast imaging practice, AJR 2026, <a href="https://doi.org/10.2214/AJR.26.35051">doi:10.2214/AJR.26.35051</a>.</p>
{prova("Mammografie, ecografie e RM mammarie da archivi pubblici: descrivi i reperti, scegli la categoria BI-RADS e confronta la tua risposta con la discussione.", 16, "Mammella: lettura mammografica e BI-RADS")}
""")

# ------------------------------------------------------------------ FIGO cervice
PAG["figo-cervice"] = dict(
 titolo="Stadiazione FIGO 2018 del carcinoma della cervice in RM — Quiz Radiologia",
 descr="Stadiazione FIGO 2018 del carcinoma della cervice uterina: tabella degli stadi, protocollo RM, anello stromale, parametri, vagina, idronefrosi, vescica e retto, linfonodi. Con casi RM reali per esercitarsi.",
 h1="Carcinoma della cervice: stadiazione FIGO 2018 in RM",
 corpo=f"""<p class="sommario">Dal 2018 la stadiazione <b>FIGO</b> del carcinoma della cervice uterina ammette l'imaging: la <b>RM della pelvi</b> è l'esame di riferimento per dimensione del tumore, invasione dei parametri, della vagina e degli organi vicini; TC o PET-TC valutano linfonodi e metastasi. Lo stadio decide fra chirurgia e chemioradioterapia.</p>

<h2>Gli stadi FIGO 2018</h2>
<div class="scorri"><table class="tab">
<thead><tr><th>Stadio</th><th>Definizione</th></tr></thead>
<tbody>
<tr><td class="cod">IA</td><td>Carcinoma invasivo diagnosticato solo al microscopio, profondità ≤ 5 mm (IA1 &lt; 3 mm; IA2 da 3 a 5 mm)</td></tr>
<tr><td class="cod">IB1</td><td>Confinato alla cervice, invasione &gt; 5 mm, diametro massimo ≤ 2 cm</td></tr>
<tr><td class="cod">IB2</td><td>Diametro &gt; 2 cm e ≤ 4 cm</td></tr>
<tr><td class="cod">IB3</td><td>Diametro &gt; 4 cm</td></tr>
<tr><td class="cod">IIA</td><td>Due terzi superiori della vagina, senza parametri (IIA1 ≤ 4 cm; IIA2 &gt; 4 cm)</td></tr>
<tr><td class="cod">IIB</td><td>Invasione dei parametri, senza arrivare alla parete pelvica</td></tr>
<tr><td class="cod">IIIA</td><td>Terzo inferiore della vagina</td></tr>
<tr><td class="cod">IIIB</td><td>Parete pelvica e/o idronefrosi o rene non funzionante (salvo altra causa)</td></tr>
<tr><td class="cod">IIIC1 / IIIC2</td><td>Linfonodi pelvici (C1) o lombo-aortici (C2), qualunque sia il tumore; si annota «r» se dall'imaging, «p» se dall'istologia</td></tr>
<tr><td class="cod">IVA</td><td>Mucosa della vescica o del retto (confermata con biopsia)</td></tr>
<tr><td class="cod">IVB</td><td>Metastasi a distanza</td></tr>
</tbody></table></div>

<h2>Il protocollo RM</h2>
<ul>
<li><b>T2 ad alta risoluzione</b> sagittale e, soprattutto, <b>assiale obliquo perpendicolare al canale cervicale</b>: è il piano in cui si giudicano anello stromale e parametri.</li>
<li><b>Diffusione (DWI)</b> con mappa ADC: il tumore è iperintenso in DWI e ipointenso in ADC; aiuta a misurarlo e a vedere piccoli residui.</li>
<li>Assiale T2 o DWI su tutto l'addome fino ai reni, per idronefrosi e linfonodi lombo-aortici.</li>
<li>Gel vaginale (facoltativo) per distendere i fornici; antiperistaltico per ridurre gli artefatti intestinali. Il mezzo di contrasto dinamico è utile soprattutto nei tumori piccoli.</li>
</ul>

<h2>Che cosa guardare, stadio per stadio</h2>
<h3>Dimensione</h3>
<p>Diametro massimo del tumore in qualsiasi piano, in T2 (confronto con la DWI): separa IB1, IB2 e IB3 e, in vagina, IIA1 da IIA2. È la misura che più spesso cambia la terapia.</p>
<h3>Anello stromale e parametri</h3>
<p>Lo stroma cervicale è un <b>anello ipointenso in T2</b> attorno al tumore iperintenso. Un anello <b>integro</b> esclude con alta affidabilità l'invasione dei parametri (stadio ≤ IIA). Si parla di <b>IIB</b> quando l'anello è interrotto a tutto spessore e il tumore si estende con margini nodulari o spiculati nel grasso parametriale o ingloba i vasi uterini. Attenzione: un anello assottigliato o l'edema peritumorale non bastano.</p>
<h3>Vagina</h3>
<p>Nel T2 sagittale la parete vaginale è ipointensa: il tumore la sostituisce. Conta il livello: terzo superiore-medio (IIA) o terzo inferiore (IIIA).</p>
<h3>Parete pelvica e ureteri</h3>
<p>Tumore a meno di 3 mm o a contatto con muscoli (otturatore interno, piriforme, elevatore dell'ano) o vasi iliaci → IIIB. Anche l'<b>idronefrosi</b> da compressione dell'uretere porta a IIIB: per questo i reni vanno sempre guardati.</p>
<h3>Vescica e retto</h3>
<p>IVA richiede l'interruzione della parete ipointensa con tumore che raggiunge la mucosa o il lume. L'<b>edema bolloso</b> della parete vescicale da solo non è IVA. La perdita del piano adiposo senza infiltrazione della parete non basta.</p>
<h3>Linfonodi</h3>
<p>Sospetti se asse corto &gt; 10 mm, forma rotonda, margini irregolari o <b>necrosi</b> (il segno più specifico). Anche un tumore piccolo con linfonodi pelvici positivi è IIIC1r.</p>

<h2>Errori frequenti</h2>
<ul>
<li>Sovrastimare i parametri per un anello assottigliato, per edema o per il piano assiale non obliquo.</li>
<li>Dimenticare reni e linfonodi lombo-aortici: idronefrosi (IIIB) e linfonodi (IIIC2) cambiano lo stadio più dell'aspetto locale.</li>
<li>Misurare il tumore solo in un piano.</li>
<li>Dare IVA per edema bolloso.</li>
</ul>
{prova("Quattro RM della pelvi con carcinoma della cervice a stadi diversi: misura il tumore, valuta anello stromale, vagina, reni e vescica e scegli lo stadio FIGO.", 4, "Carcinoma della cervice: stadiazione FIGO in RM")}
""")

# ------------------------------------------------------------------ Embolia
PAG["embolia-polmonare"] = dict(
 titolo="Embolia polmonare in angio-TC: segni, cuore destro e trappole — Quiz Radiologia",
 descr="Embolia polmonare all'angio-TC per specializzandi: protocollo, segni di embolo acuto e cronico, sovraccarico del ventricolo destro (VD/VS), infarto polmonare, artefatti che simulano trombi, esame non diagnostico. Con casi reali.",
 h1="Embolia polmonare in angio-TC: segni, cuore destro e trappole",
 corpo=f"""<p class="sommario">L'<b>angio-TC delle arterie polmonari</b> è l'esame di riferimento quando si sospetta un'embolia polmonare. Un referto utile risponde a quattro domande: l'esame è diagnostico? Ci sono emboli, e fin dove? C'è sovraccarico del cuore destro? Ci sono altre cause dei sintomi?</p>

<h2>1. L'esame è diagnostico?</h2>
<ul>
<li>Acquisizione con <b>bolus tracking</b> sul tronco polmonare; opacizzazione adeguata intorno a <b>250 HU</b> o più nel tronco. Sotto, i rami segmentari e sottosegmentari non sono valutabili e va scritto nel referto.</li>
<li>Artefatti da <b>respiro</b> e da movimento cardiaco alle basi.</li>
<li><b>Interruzione transitoria del contrasto</b>: un'inspirazione profonda richiama sangue non opacizzato dalla vena cava inferiore e lo fa arrivare nelle arterie polmonari; è più frequente in gravidanza. Il segno: arterie poco opacizzate con aorta ben opacizzata.</li>
</ul>

<h2>2. I segni dell'embolo</h2>
<h3>Acuto</h3>
<ul>
<li><b>Difetto di riempimento</b> centrale nel lume, circondato da contrasto: «a ciambella» in sezione trasversale, «a binario» in sezione longitudinale.</li>
<li>Embolo che occlude il vaso, che appare <b>ingrandito</b> rispetto agli altri.</li>
<li>Margini che formano un <b>angolo acuto</b> con la parete (a menisco).</li>
<li>Emboli «a sella» sulla biforcazione del tronco polmonare.</li>
</ul>
<h3>Cronico (CTEPH)</h3>
<ul>
<li>Trombo <b>eccentrico</b>, aderente alla parete con angolo ottuso, talora calcifico.</li>
<li>Bande e reti intraluminali, stenosi, vasi ridotti di calibro.</li>
<li>Perfusione a mosaico, arterie bronchiali ipertrofiche, tronco polmonare dilatato.</li>
</ul>

<h2>3. Il cuore destro</h2>
<p>Il sovraccarico del ventricolo destro identifica i pazienti più a rischio e va sempre riportato:</p>
<ul>
<li>Rapporto <b>VD/VS &gt; 1</b> (diametri massimi trasversali, in assiale o nella ricostruzione quattro camere);</li>
<li><b>setto interventricolare</b> rettilineo o spostato verso sinistra;</li>
<li><b>reflusso</b> del mezzo di contrasto in vena cava inferiore e vene sovraepatiche;</li>
<li>tronco polmonare dilatato (più tipico della forma cronica).</li>
</ul>

<h2>4. Il parenchima e le altre cause</h2>
<p>L'<b>infarto polmonare</b> è un'opacità periferica a cuneo con base sulla pleura, spesso nei lobi inferiori, a volte con alone invertito; può associarsi un piccolo versamento. Guardare sempre anche aorta, pericardio, pleura, coste e addome superiore: la dispnea ha molte altre cause (polmonite, scompenso, dissezione, pneumotorace).</p>

<h2>Trappole che simulano un embolo</h2>
<ul>
<li><b>Artefatto da mescolamento</b> o da flusso: difetto mal definito, sparisce con finestre larghe o nella fase più tardiva; misura HU più alta di un trombo.</li>
<li><b>Vene polmonari</b> scambiate per arterie: seguire il vaso fino all'atrio sinistro o accanto al bronco (l'arteria accompagna il bronco).</li>
<li><b>Linfonodi ilari</b> e bronchi pieni di muco accanto all'arteria.</li>
<li>Artefatti a striscia dal contrasto denso in vena cava superiore.</li>
<li>Effetto di volume parziale nei rami che decorrono nel piano di scansione: controllare nelle ricostruzioni MPR.</li>
</ul>

<h2>Il referto e la comunicazione</h2>
<p>Un'embolia polmonare, soprattutto con sovraccarico destro, è un <b>risultato critico</b>: va comunicata subito al medico richiedente, e la comunicazione va documentata. Nel referto: sede più prossimale degli emboli, lato, segni di sovraccarico destro, qualità dell'esame, reperti associati.</p>
<div class="prova"><b>Mettiti alla prova su casi reali.</b> Quattro angio-TC del torace da archivi pubblici, con emboli centrali e periferici: scorri le immagini, usa MPR e finestre, misura VD/VS, rispondi e scegli come comunicare l'esito.<br>
<span class="muto">Sono nel percorso «Urgenze: embolia polmonare» (18 casi: anche aorta, ictus, traumi e fratture), con visualizzatore DICOM nel browser, test d'ingresso e attestato finale. Gratuito.</span><br>
<a class="btn" href="/#/allenamento">Apri i percorsi su radio-quiz.it</a></div>
""")

def prova_caso(testo, casi):
    bott = " ".join(f'<a class="btn" href="/?da=argomenti#/caso/{i}">▶ {html.escape(e)}</a>' for i, e in casi)
    return f"""<div class="prova"><b>Prova subito, senza iscriverti.</b> {testo}<br>{bott}<br>
<span class="muto">Immagini DICOM anonime da archivi pubblici, visualizzatore nel browser, correzione immediata. Gratuito; con l'iscrizione trovi oltre 170 casi e i percorsi con attestato.</span></div>"""

# ------------------------------------------------------------------ polso nel bambino (27/11)
PAG["fratture-polso-bambino"] = dict(
 oggi="2026-11-27",
 titolo="Fratture del polso nel bambino: Salter-Harris, torus e greenstick — Quiz Radiologia",
 descr="Fratture del radio distale nel bambino per specializzandi: cartilagine di accrescimento, classificazione di Salter-Harris (I–V), fratture a toro, a legno verde e complete, cosa scrivere nel referto. Con casi reali da provare senza iscriversi.",
 h1="Fratture del polso nel bambino: Salter-Harris, torus e greenstick",
 corpo=f"""<p class="sommario">Il polso è la sede più frequente di frattura nel bambino. L'osso in crescita si rompe in modo diverso da quello dell'adulto: la <b>cartilagine di accrescimento</b> (fisi) è il punto debole, e la corticale è più elastica. Il referto deve dire se la fisi è coinvolta, quanto è spostato il frammento e se ci sono lesioni associate.</p>

<h2>1. L'anatomia che serve</h2>
<ul>
<li><b>Epifisi</b> (estremità, con il nucleo di ossificazione), <b>fisi</b> (banda radiotrasparente di cartilagine), <b>metafisi</b> (osso spugnoso subito sotto la fisi), diafisi.</li>
<li>La fisi distale del radio si chiude intorno ai 16-19 anni, prima nelle ragazze. Fino ad allora una banda chiara regolare è normale, non una frattura: confronta lo spessore lungo tutta la fisi e, nel dubbio, con il lato opposto.</li>
<li>Sempre <b>due proiezioni</b> (antero-posteriore e laterale): molte fratture e quasi tutti gli spostamenti si vedono solo in laterale.</li>
</ul>

<h2>2. La classificazione di Salter-Harris</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Tipo</th><th>Rima di frattura</th><th>Note</th></tr></thead><tbody>
<tr><td class="cod">I</td><td>Solo attraverso la fisi</td><td>La radiografia può essere normale o mostrare solo una fisi allargata e la tumefazione dei tessuti molli.</td></tr>
<tr><td class="cod">II</td><td>Fisi + un frammento di metafisi (frammento di Thurston-Holland)</td><td>La più frequente (circa tre su quattro); di solito buona prognosi.</td></tr>
<tr><td class="cod">III</td><td>Fisi + epifisi, fino all'articolazione</td><td>Intra-articolare: serve una riduzione anatomica.</td></tr>
<tr><td class="cod">IV</td><td>Attraverso epifisi, fisi e metafisi</td><td>Intra-articolare; rischio di ponte osseo attraverso la fisi.</td></tr>
<tr><td class="cod">V</td><td>Schiacciamento della fisi</td><td>Spesso non visibile all'inizio; si riconosce dopo, dal disturbo di crescita.</td></tr>
</tbody></table></div>
<p>Più alto il tipo, maggiore il rischio di <b>arresto o deviazione della crescita</b>. Il mnemonico inglese «SALTR» (Slipped, Above, Lower, Through, Rammed) aiuta a ricordarli.</p>

<h2>3. Le fratture che non coinvolgono la fisi</h2>
<ul>
<li><b>Frattura a toro</b> (buckle): la corticale metafisaria si incurva o fa un piccolo gradino per compressione, senza rima completa. Si vede spesso meglio in laterale. È stabile.</li>
<li><b>Frattura a legno verde</b> (greenstick): corticale rotta dal lato della convessità e solo incurvata dal lato opposto.</li>
<li><b>Incurvamento plastico</b>: l'osso si piega senza rima visibile; si sospetta dal confronto con l'altro osso o con il lato sano.</li>
<li><b>Frattura completa</b> metafisaria o diafisaria: misura angolazione (in gradi) e spostamento (in percentuale del diametro). Nel bambino piccolo le angolazioni sul piano del movimento del polso rimodellano molto; meno quelle rotatorie e quelle vicino alla fine della crescita.</li>
</ul>

<h2>4. Cosa guardare sempre</h2>
<ul>
<li>Lo <b>stiloide ulnare</b> e l'ulna distale: una frattura associata è frequente.</li>
<li>Una frattura isolata della diafisi di radio o ulna fa cercare una lussazione: <b>Monteggia</b> (ulna + capitello radiale lussato: controlla il gomito) e <b>Galeazzi</b> (radio + articolazione radio-ulnare distale).</li>
<li>Lo <b>scafoide</b> negli adolescenti, i tessuti molli (tumefazione, linee adipose spostate).</li>
</ul>

<h2>Il referto</h2>
<p>Osso e segmento (epifisi, fisi, metafisi), tipo di Salter-Harris se la fisi è coinvolta, direzione e entità dello spostamento e dell'angolazione nelle due proiezioni, interessamento articolare, lesioni associate. Una frattura scomposta che richiede riduzione va comunicata subito al medico del Pronto soccorso.</p>
""" + prova_caso("Due radiografie del polso di bambini dopo un trauma: trova la frattura, dille il tipo e indica la condotta.",
    [("caso-tcia-094", "Polso di un ragazzo di 13 anni"), ("caso-tcia-096", "Polso di un bambino di 9 anni")]))

# ------------------------------------------------------------------ femore prossimale (27/11)
PAG["fratture-femore-prossimale"] = dict(
 oggi="2026-11-27",
 titolo="Fratture del femore prossimale in RX: collo, pertrocanteriche e Garden — Quiz Radiologia",
 descr="Fratture del femore prossimale per specializzandi: intracapsulari ed extracapsulari, classificazione di Garden, segni alla radiografia, frattura occulta e quando chiedere RM o TC, cosa scrivere nel referto. Con un caso reale da provare senza iscriversi.",
 h1="Fratture del femore prossimale in radiografia: collo, pertrocanteriche e Garden",
 corpo=f"""<p class="sommario">Nell'anziano una caduta banale e il dolore all'anca con l'arto accorciato ed extraruotato fanno pensare a una frattura del femore prossimale. La distinzione che conta per il chirurgo è tra fratture <b>intracapsulari</b> (del collo) ed <b>extracapsulari</b> (trocanteriche): cambiano il rischio per la vascolarizzazione della testa e il tipo di intervento.</p>

<h2>1. Le proiezioni</h2>
<ul>
<li><b>Bacino antero-posteriore</b>, con le due anche a confronto, e <b>proiezione assiale</b> (laterale) dell'anca dolente.</li>
<li>Nell'antero-posteriore l'arto extraruotato accorcia il collo e può nascondere la frattura: il piccolo trocantere molto visibile è un indizio di extrarotazione.</li>
</ul>

<h2>2. Intracapsulari ed extracapsulari</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Sede</th><th>Comprende</th><th>Perché conta</th></tr></thead><tbody>
<tr><td class="cod">Intracapsulari</td><td>Sottocapitate, transcervicali, basicervicali</td><td>Possono interrompere i vasi che nutrono la testa: rischio di necrosi avascolare e di mancata consolidazione. Se scomposte, nell'anziano spesso endoprotesi o protesi.</td></tr>
<tr><td class="cod">Extracapsulari</td><td>Pertrocanteriche (intertrocanteriche), sottotrocanteriche</td><td>Vascolarizzazione conservata, consolidano bene; di solito osteosintesi (chiodo endomidollare o vite-placca). Conta la stabilità: parete mediale (piccolo trocantere) e laterale.</td></tr>
</tbody></table></div>

<h2>3. La classificazione di Garden (fratture del collo)</h2>
<ul>
<li><b>I</b>: incompleta o impattata in valgo; <b>II</b>: completa, non scomposta;</li>
<li><b>III</b>: completa, parzialmente scomposta (le trabecole della testa non sono allineate a quelle dell'acetabolo); <b>IV</b>: completa e del tutto scomposta.</li>
<li>Nella pratica si distingue soprattutto tra <b>non scomposte (I-II)</b> e <b>scomposte (III-IV)</b>, che è anche la distinzione più riproducibile tra osservatori.</li>
</ul>

<h2>4. I segni alla radiografia</h2>
<ul>
<li>Interruzione o gradino della corticale del collo, soprattutto lungo il margine superiore e inferiore.</li>
<li><b>Linea sclerotica</b> di impatto (trabecole sovrapposte) nella frattura ingranata.</li>
<li>Perdita della continuità della <b>linea di Shenton</b> (margine inferiore del collo – margine superiore del forame otturato).</li>
<li>Angolo cervico-diafisario alterato, trabecole spezzate, risalita e accorciamento del femore.</li>
</ul>

<h2>5. Radiografia negativa con forte sospetto</h2>
<p>Una parte delle fratture, soprattutto nell'osteoporosi, non si vede in radiografia (frattura <b>occulta</b>). Se il dolore impedisce il carico, la <b>RM</b> è l'esame più sensibile (edema e rima ipointensa in T1); la <b>TC</b> è l'alternativa quando la RM non è disponibile. Nello stesso esame guarda <b>rami pubici, acetabolo e sacro</b>, che danno lo stesso dolore.</p>

<h2>Il referto</h2>
<p>Lato, sede (intracapsulare o extracapsulare, livello), scomposizione (Garden per il collo), comminuzione e interessamento del piccolo trocantere per le pertrocanteriche, osso patologico (lesioni litiche), artrosi e protesi controlaterale, altre fratture del bacino.</p>
""" + prova_caso("La radiografia del bacino di un paziente in Pronto soccorso con dolore all'anca dopo un trauma: trova la frattura e definisci la sede.",
    [("caso-tcia-098", "RX del bacino in Pronto soccorso")]))

# ------------------------------------------------------------------ dissezione aortica (27/11)
PAG["dissezione-aortica"] = dict(
 oggi="2026-11-27",
 titolo="Dissezione aortica in angio-TC: Stanford, DeBakey, vero e falso lume — Quiz Radiologia",
 descr="Dissezione aortica per specializzandi: protocollo dell'angio-TC, classificazioni di Stanford e DeBakey, come distinguere vero e falso lume, malperfusione degli organi, ematoma intramurale e ulcera penetrante, trappole. Con un caso reale da provare senza iscriversi.",
 h1="Dissezione aortica in angio-TC: classificazione, vero e falso lume, malperfusione",
 corpo=f"""<p class="sommario">Nella <b>dissezione aortica</b> il sangue entra nella parete attraverso una lacerazione dell'intima e la separa: il <b>flap</b> intimale divide il <b>vero lume</b> dal <b>falso lume</b>. Insieme all'ematoma intramurale e all'ulcera penetrante fa parte della <b>sindrome aortica acuta</b>, un'urgenza in cui il radiologo deve rispondere in fretta a domande precise.</p>

<h2>1. Il protocollo</h2>
<ul>
<li><b>Senza contrasto</b>: per l'<b>ematoma intramurale</b> (ispessimento a semiluna della parete, spontaneamente iperdenso) e per le calcificazioni intimali spostate verso il centro.</li>
<li><b>Fase arteriosa</b>, possibilmente sincronizzata con l'ECG per la radice e l'aorta ascendente (il movimento cardiaco crea falsi flap); dall'arco sovraortico alle arterie femorali.</li>
<li><b>Fase tardiva</b>: il falso lume può riempirsi lentamente e sembrare trombizzato in arteriosa.</li>
</ul>

<h2>2. Le classificazioni</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Classificazione</th><th>Tipo</th><th>Estensione</th></tr></thead><tbody>
<tr><td class="cod">Stanford</td><td>A</td><td>Coinvolge l'aorta ascendente, qualunque sia la sede della lacerazione: di regola chirurgia urgente.</td></tr>
<tr><td class="cod">Stanford</td><td>B</td><td>Non coinvolge l'ascendente: terapia medica, endovascolare se complicata.</td></tr>
<tr><td class="cod">DeBakey</td><td>I · II · III</td><td>I: dall'ascendente oltre l'arco; II: solo l'ascendente; III: discendente (IIIa sopra il diaframma, IIIb anche sotto).</td></tr>
</tbody></table></div>

<h2>3. Vero e falso lume</h2>
<ul>
<li>Il <b>vero lume</b> è in continuità con l'aorta non dissecata, spesso più piccolo e compresso, con il contrasto più denso nelle prime fasi.</li>
<li>Il <b>falso lume</b> è di solito più grande; ha il <b>segno del becco</b> (angolo acuto tra flap e parete), può contenere sottili «ragnatele» (cobweb) e trombo parziale.</li>
<li>Segui il flap su tutte le immagini e nelle ricostruzioni: indica la <b>porta di entrata</b> e i rientri, se visibili.</li>
</ul>

<h2>4. Le complicanze da cercare</h2>
<ul>
<li><b>Malperfusione</b>: da quale lume nascono tronco celiaco, mesenterica superiore, renali e iliache; reni ipoperfusi, intestino ischemico, arti.</li>
<li><b>Rottura</b>: ematoma periaortico o mediastinico, emotorace; nel tipo A <b>emopericardio</b> e coinvolgimento delle coronarie e della valvola aortica.</li>
<li>Diametro massimo dell'aorta e del falso lume, utile per il controllo nel tempo.</li>
</ul>

<h2>Trappole</h2>
<ul>
<li>Artefatto da <b>pulsazione</b> della radice senza sincronizzazione ECG: falsa linea nell'ascendente.</li>
<li>Artefatti a striscia dal contrasto denso nella vena brachiocefalica sinistra.</li>
<li><b>Trombo murale</b> di un aneurisma scambiato per falso lume trombizzato: nel trombo murale le calcificazioni intimali sono all'esterno, nella dissezione sono spostate verso il lume.</li>
</ul>

<h2>Il referto e la comunicazione</h2>
<p>Tipo (Stanford e DeBakey), estensione, porta di entrata, rapporti dei rami con i due lumi, segni di malperfusione e di rottura, diametri. È un <b>risultato critico</b>: va comunicato subito a voce al medico richiedente e al chirurgo vascolare o cardiochirurgo, e documentato.</p>
""" + prova_caso("Angio-TC dell'aorta toraco-addominale di un paziente con dolore toracico e dorsale: riconosci la dissezione, classificala e controlla da dove nascono i rami viscerali.",
    [("caso-tcia-118", "Angio-TC dell'aorta")]))

# ------------------------------------------------------------------ massa cerebrale in RM (27/11)
PAG["massa-cerebrale-rm"] = dict(
 oggi="2026-11-27",
 titolo="Massa cerebrale in RM: metastasi o glioma? Segni e diagnosi differenziale — Quiz Radiologia",
 descr="Lesione cerebrale in RM per specializzandi: segni delle metastasi e dei gliomi (anche l'astrocitoma IDH-mutato e il segno del mismatch T2-FLAIR), lesioni con anello, diffusione e perfusione, cosa scrivere nel referto. Con casi reali da provare senza iscriversi.",
 h1="Massa cerebrale in RM: metastasi o glioma?",
 corpo=f"""<p class="sommario">Davanti a una lesione cerebrale in RM la prima domanda è: <b>metastasi o tumore primitivo</b>? La storia clinica conta molto (un tumore noto rende la metastasi la prima ipotesi nell'adulto), ma le immagini danno indizi forti: numero, sede, edema, impregnazione, diffusione.</p>

<h2>1. Le sequenze</h2>
<ul>
<li><b>T2 e FLAIR</b> per la lesione e l'edema; <b>T1 dopo gadolinio</b>, meglio volumetrica con strati sottili, per le lesioni piccole; <b>diffusione</b> (DWI e mappa ADC); <b>SWI</b> o T2* per sangue e calcio.</li>
<li>La <b>perfusione</b> (rCBV) e la spettroscopia aiutano nei casi dubbi.</li>
</ul>

<h2>2. Le metastasi</h2>
<ul>
<li>Spesso <b>multiple</b> (ma una lesione singola non esclude una metastasi).</li>
<li>Alla <b>giunzione tra corteccia e sostanza bianca</b> e nelle zone di confine tra territori arteriosi; circa 80% negli emisferi cerebrali, 15% nel cervelletto, il resto nel tronco.</li>
<li><b>Edema vasogenico</b> ampio rispetto alle dimensioni della lesione; impregnazione nodulare o ad anello.</li>
<li>Primitivi più frequenti: polmone, mammella, melanoma, rene, colon. Tendono a <b>sanguinare</b> soprattutto melanoma, rene, tiroide e coriocarcinoma.</li>
</ul>

<h2>3. I gliomi</h2>
<ul>
<li><b>Glioma di basso grado</b> (per esempio l'astrocitoma IDH-mutato di grado 2): area iperintensa in T2/FLAIR nella sostanza bianca e nella corteccia, effetto massa modesto, edema scarso, impregnazione assente o minima.</li>
<li><b>Segno del mismatch T2-FLAIR</b>: lesione omogeneamente iperintensa in T2 e quasi ipointensa in FLAIR al centro, con un orletto iperintenso. Ha alta specificità per l'astrocitoma IDH-mutato senza codelezione 1p/19q.</li>
<li><b>Glioblastoma</b>: impregnazione irregolare ad anello spesso, necrosi centrale, infiltrazione del corpo calloso («a farfalla»); l'alterazione intorno contiene tumore infiltrante, non solo edema.</li>
<li>La classificazione OMS dei tumori del sistema nervoso centrale (5ª edizione, 2021) si basa anche sulle alterazioni molecolari: in RM si propone l'ipotesi, la diagnosi è istologica e molecolare.</li>
</ul>

<h2>4. Lesioni con impregnazione ad anello: la diagnosi differenziale</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Lesione</th><th>Indizi</th></tr></thead><tbody>
<tr><td class="cod">Ascesso</td><td>Forte restrizione della diffusione al centro; capsula liscia, più sottile verso il ventricolo.</td></tr>
<tr><td class="cod">Metastasi</td><td>Spesso multiple, sede cortico-sottocorticale, edema ampio, perfusione bassa nell'edema intorno.</td></tr>
<tr><td class="cod">Glioblastoma</td><td>Anello irregolare e spesso, necrosi, corpo calloso, perfusione alta anche intorno alla parte impregnata.</td></tr>
<tr><td class="cod">Demielinizzazione</td><td>Anello incompleto, aperto verso la corteccia; poco effetto massa per le dimensioni.</td></tr>
<tr><td class="cod">Linfoma</td><td>Periventricolare o del corpo calloso, restrizione della diffusione omogenea; nell'immunocompetente raramente necrotico.</td></tr>
</tbody></table></div>

<h2>Il referto</h2>
<p>Numero, sede e dimensioni delle lesioni, impregnazione, diffusione, emorragia, edema ed effetto massa (spostamento della linea mediana, ernie, idrocefalo). Un effetto massa importante o un'ernia in atto vanno comunicati subito.</p>
""" + prova_caso("Due RM dell'encefalo: una donna con un carcinoma renale noto e una giovane donna con una lesione frontale. Metastasi o glioma?",
    [("caso-tcia-062", "RM: donna di 74 anni con carcinoma renale"), ("caso-tcia-060", "RM: donna di 22 anni, lesione frontale")]))

def apri_casi(testo, casi):
    voci = "".join(f'<li><a href="/casi-clinici/{i}.html">{html.escape(e)}</a></li>' for i, e in casi)
    return f"""<div class="prova"><b>Allenati sui casi.</b> {testo}<ul>{voci}</ul>
<span class="muto">Immagini DICOM anonime da archivi pubblici, visualizzatore nel browser, correzione e discussione. Gratuito, con iscrizione.</span></div>"""

# ------------------------------------------------------------------ nodulo polmonare (29/11)
PAG["nodulo-polmonare"] = dict(
 oggi="2026-11-29",
 titolo="Nodulo polmonare in TC: Fleischner 2017 e Lung-RADS — Quiz Radiologia",
 descr="Nodulo polmonare in TC per specializzandi: come si misura, nodulo solido, a vetro smerigliato e parzialmente solido, raccomandazioni Fleischner 2017 per i noduli incidentali e Lung-RADS per lo screening. Con casi reali.",
 h1="Nodulo polmonare in TC: Fleischner 2017 e Lung-RADS",
 corpo=f"""<p class="sommario">Il nodulo polmonare è una delle domande più frequenti in TC del torace. Per rispondere servono tre cose: <b>che tipo di nodulo è</b> (solido, a vetro smerigliato, parzialmente solido), <b>quanto è grande</b> misurato in modo corretto, e <b>in quale contesto</b> è stato trovato: per caso (raccomandazioni della Fleischner Society) o in un programma di screening (Lung-RADS).</p>

<h2>1. Il tipo di nodulo</h2>
<ul>
<li><b>Solido</b>: densità di tessuto molle che nasconde vasi e bronchi.</li>
<li><b>A vetro smerigliato</b> (non solido): aumento di densità attraverso il quale si vedono vasi e pareti bronchiali.</li>
<li><b>Parzialmente solido</b>: componente a vetro smerigliato con una parte solida. La <b>dimensione della parte solida</b> guida la gestione ed è il fattore più legato all'invasività.</li>
<li>Segni di benignità: calcificazione diffusa, centrale, lamellare o «a popcorn»; grasso nel nodulo (amartoma); forma perifissurale triangolare o lentiforme (linfonodo intrapolmonare).</li>
</ul>

<h2>2. Come si misura</h2>
<ul>
<li>Strati sottili (≤ 1,5 mm), finestra polmonare.</li>
<li>Per Fleischner: <b>media del diametro maggiore e del diametro minore</b>, arrotondata al millimetro, sul piano in cui il nodulo è più grande. Sotto i 3 mm non si danno misure: si parla di micronodulo.</li>
<li>La <b>volumetria</b> è più riproducibile, soprattutto per valutare la crescita; il tempo di raddoppiamento dei noduli solidi maligni è di solito tra 20 e 400 giorni.</li>
<li>Una crescita significativa al controllo è in genere ≥ 2 mm di diametro medio.</li>
</ul>

<h2>3. Noduli incidentali: Fleischner 2017</h2>
<p>Si applicano agli adulti di almeno 35 anni, <b>non</b> ai pazienti con tumore noto, agli immunodepressi o allo screening.</p>
<div class="scorri"><table class="tab">
<thead><tr><th>Nodulo solido singolo</th><th>Basso rischio</th><th>Alto rischio</th></tr></thead>
<tbody>
<tr><td class="cod">&lt; 6 mm</td><td>Nessun controllo di routine</td><td>TC facoltativa a 12 mesi</td></tr>
<tr><td class="cod">6–8 mm</td><td>TC a 6–12 mesi, poi valutare a 18–24 mesi</td><td>TC a 6–12 mesi, poi a 18–24 mesi</td></tr>
<tr><td class="cod">&gt; 8 mm</td><td colspan="2">Valutare TC a 3 mesi, PET-TC o prelievo di tessuto</td></tr>
</tbody></table></div>
<div class="scorri"><table class="tab">
<thead><tr><th>Nodulo subsolido</th><th>Gestione</th></tr></thead>
<tbody>
<tr><td class="cod">Vetro smerigliato &lt; 6 mm</td><td>Nessun controllo di routine</td></tr>
<tr><td class="cod">Vetro smerigliato ≥ 6 mm</td><td>TC a 6–12 mesi per confermare che persiste, poi ogni 2 anni fino a 5 anni</td></tr>
<tr><td class="cod">Parzialmente solido &lt; 6 mm</td><td>Nessun controllo di routine</td></tr>
<tr><td class="cod">Parzialmente solido ≥ 6 mm</td><td>TC a 3–6 mesi per confermare che persiste; se resta e la parte solida è &lt; 6 mm, TC annuale per 5 anni; una parte solida ≥ 6 mm è molto sospetta</td></tr>
</tbody></table></div>
<p>Per i noduli <b>multipli</b> si gestisce quello più sospetto. Il rischio «alto» o «basso» dipende da fumo, età, familiarità, esposizioni e dall'aspetto del nodulo (margini spiculati, sede nei lobi superiori).</p>

<h2>4. Screening con TC a bassa dose: Lung-RADS</h2>
<p>Nello screening si usa il <b>Lung-RADS</b> dell'American College of Radiology (versione 2022), con categorie che sostituiscono le raccomandazioni Fleischner:</p>
<ul>
<li><b>0</b> incompleto; <b>1</b> negativo; <b>2</b> aspetto benigno: si continua il controllo annuale;</li>
<li><b>3</b> probabilmente benigno (per esempio nodulo solido di 6–8 mm all'esame basale): TC a bassa dose a 6 mesi;</li>
<li><b>4A</b> sospetto (per esempio solido di 8–15 mm): TC a 3 mesi, PET-TC se c'è una parte solida ≥ 8 mm;</li>
<li><b>4B</b> e <b>4X</b> molto sospetto (per esempio solido ≥ 15 mm o nodulo nuovo o in crescita ≥ 8 mm, o caratteristiche aggiuntive): TC del torace, PET-TC o prelievo secondo il caso.</li>
</ul>
<p>Le soglie dipendono da tipo di nodulo, esame basale o di controllo e crescita: per la tabella completa fare riferimento al documento ACR. Il modificatore <b>S</b> segnala un reperto incidentale significativo non polmonare (per esempio calcificazioni coronariche importanti o un aneurisma).</p>

<h2>Errori frequenti</h2>
<ul>
<li>Usare Fleischner nello screening o nei pazienti oncologici.</li>
<li>Misurare il solo diametro maggiore, o misurare l'intero nodulo parzialmente solido invece della sua parte solida quando conta.</li>
<li>Non confrontare con gli esami precedenti: un nodulo stabile da 2 anni (solido) o da 5 anni (subsolido) cambia la gestione.</li>
<li>Dimenticare i reperti fuori dal polmone.</li>
</ul>
""" + apri_casi("TC del torace con noduli incidentali e TC di screening a bassa dose: trova i noduli, misurali, classificali e decidi il controllo.",
    [("caso-tcia-001", "TC del torace: nodulo polmonare"), ("caso-tcia-025", "TC torace: nodulo del lobo superiore sinistro"),
     ("caso-tcia-036", "TC torace simulata: due noduli, due gestioni"), ("caso-tcia-110", "TC di screening: controllo annuale"),
     ("caso-tcia-111", "TC di screening: terzo controllo"), ("caso-tcia-112", "TC di screening: esame basale")]))

# ------------------------------------------------------------------ TC encefalo in urgenza (29/11)
PAG["tc-encefalo-urgenza"] = dict(
 oggi="2026-11-29",
 titolo="TC dell'encefalo in urgenza: emorragie e ictus ischemico — Quiz Radiologia",
 descr="TC dell'encefalo senza mezzo di contrasto in Pronto soccorso per specializzandi: ematoma intraparenchimale, subdurale, epidurale, emorragia subaracnoidea, segni precoci di ictus ischemico e ASPECTS, cosa comunicare subito. Con casi.",
 h1="TC dell'encefalo in urgenza: emorragie e ictus ischemico",
 corpo=f"""<p class="sommario">La TC dell'encefalo <b>senza mezzo di contrasto</b> è il primo esame in Pronto soccorso per deficit neurologico improvviso, trauma cranico, cefalea improvvisa e alterazione della coscienza. La prima domanda è sempre: <b>c'è sangue?</b> Poi: c'è un'ischemia visibile, c'è effetto massa, ci sono ernie o idrocefalo?</p>

<h2>1. Leggere con metodo</h2>
<ul>
<li>Finestre: encefalo (circa L 40, W 80), «stroke» più stretta (circa L 35, W 30–40) per i segni precoci di ischemia, subdurale (più larga, circa L 75, W 215) per le raccolte sottili vicino alla teca, osso per le fratture.</li>
<li>Percorso: sangue (parenchima, ventricoli, cisterne, spazi extra-assiali), sostanza grigia e bianca, ventricoli e cisterne, linea mediana, osso e tessuti molli.</li>
<li>Il sangue acuto è <b>iperdenso</b> (circa 50–70 HU, di più se retratto); diventa isodenso in giorni o settimane e ipodenso dopo.</li>
</ul>

<h2>2. Le emorragie</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Tipo</th><th>Aspetto</th><th>Indizi</th></tr></thead><tbody>
<tr><td class="cod">Intraparenchimale</td><td>Raccolta iperdensa nel parenchima, con edema intorno</td><td>Nei gangli della base, nel talamo, nel ponte e nel cervelletto: tipica dell'ipertensione. Lobare nell'anziano: angiopatia amiloide. Il volume si stima con la formula ABC/2.</td></tr>
<tr><td class="cod">Subdurale</td><td>Raccolta a mezzaluna lungo la convessità</td><td>Supera le suture craniche, non la linea mediana (si estende lungo la falce e il tentorio). Frequente nell'anziano e in terapia anticoagulante, anche dopo traumi lievi.</td></tr>
<tr><td class="cod">Epidurale</td><td>Raccolta biconvessa (lenticolare)</td><td>Di solito non supera le suture; spesso con frattura temporale e lesione dell'arteria meningea media. Può peggiorare rapidamente.</td></tr>
<tr><td class="cod">Subaracnoidea</td><td>Iperdensità nelle cisterne della base, nelle scissure e nei solchi</td><td>Cefalea improvvisa «la peggiore della vita»: sospettare la rottura di un aneurisma. La sensibilità della TC è molto alta nelle prime 6 ore e cala nei giorni successivi.</td></tr>
<tr><td class="cod">Intraventricolare</td><td>Sangue nei ventricoli, livelli nei corni occipitali</td><td>Rischio di idrocefalo.</td></tr>
</tbody></table></div>

<h2>3. L'ictus ischemico</h2>
<p>Nelle prime ore la TC può essere normale: serve soprattutto per <b>escludere l'emorragia</b> prima della trombolisi. I segni precoci da cercare:</p>
<ul>
<li><b>Arteria iperdensa</b> (per esempio la cerebrale media): trombo nel vaso.</li>
<li><b>Perdita della differenziazione</b> tra grigia e bianca: scomparsa del nastro insulare, nucleo lenticolare mal visibile.</li>
<li><b>Rigonfiamento</b> dei giri e appianamento dei solchi.</li>
<li>L'<b>ASPECTS</b> divide il territorio della cerebrale media in 10 regioni e toglie un punto per ogni regione con segni precoci (10 = normale). Un valore basso indica un'area ischemica estesa.</li>
</ul>
<p>Le decisioni sul trattamento (trombolisi entro le finestre previste, trombectomia meccanica nelle occlusioni dei grossi vasi) richiedono spesso anche angio-TC e, in casi selezionati, TC perfusionale, secondo i protocolli locali.</p>

<h2>4. Effetto massa e cosa comunicare subito</h2>
<ul>
<li>Spostamento della linea mediana (in millimetri, a livello del setto pellucido), compressione dei ventricoli, cancellazione delle cisterne.</li>
<li><b>Ernie</b>: sottofalcina, transtentoriale (uncale), tonsillare.</li>
<li>Idrocefalo acuto.</li>
<li>Sono <b>risultati critici</b>: emorragia acuta, ernia, idrocefalo acuto, ischemia estesa vanno comunicati subito al medico che ha in carico il paziente.</li>
</ul>

<h2>Errori frequenti</h2>
<ul>
<li>Non vedere un subdurale sottile perché si guarda solo la finestra encefalo.</li>
<li>Scambiare per sangue la falce o il tentorio calcifici, o l'iperdensità «fisiologica» dei seni venosi con ematocrito alto.</li>
<li>Considerare normale una TC eseguita molto presto in un ictus: l'esame negativo non esclude l'ischemia.</li>
</ul>
""" + apri_casi("TC dell'encefalo senza mezzo di contrasto di pazienti arrivati in Pronto soccorso: riconosci il quadro, descrivilo e decidi che cosa comunicare.",
    [("caso-tcia-177", "TC encefalo simulata: deficit improvviso di forza"), ("caso-tcia-181", "TC encefalo simulata: al risveglio non riesce a parlare"),
     ("caso-tcia-182", "TC encefalo simulata: caduta in casa"), ("caso-tcia-183", "TC encefalo simulata: cefalea improvvisa"),
     ("caso-tcia-184", "TC encefalo: donna di 45 anni"), ("caso-tcia-185", "TC encefalo: uomo di 87 anni")]))

# ------------------------------------------------------------------ PI-RADS (29/11)
PAG["pi-rads"] = dict(
 oggi="2026-11-29",
 titolo="PI-RADS 2.1 nella RM della prostata: punteggi e zone — Quiz Radiologia",
 descr="PI-RADS 2.1 per specializzandi: protocollo RM multiparametrica della prostata, punteggi da 1 a 5 nella zona periferica (diffusione) e nella zona di transizione (T2), ruolo del contrasto, errori frequenti. Con casi RM reali.",
 h1="PI-RADS 2.1 nella RM della prostata",
 corpo=f"""<p class="sommario">Il <b>PI-RADS</b> (Prostate Imaging Reporting and Data System, versione 2.1) dà a ogni lesione della prostata un punteggio da 1 a 5 che esprime la probabilità di un <b>tumore clinicamente significativo</b>. Il punteggio dipende dalla zona: nella zona periferica comanda la <b>diffusione</b>, nella zona di transizione il <b>T2</b>.</p>

<h2>1. Il protocollo</h2>
<ul>
<li><b>T2</b> ad alta risoluzione su almeno due piani: anatomia, zona di transizione, capsula.</li>
<li><b>Diffusione</b> con mappa ADC e un'immagine ad alto valore di b (≥ 1400 s/mm²).</li>
<li><b>Dinamica con contrasto</b> (DCE): ha un ruolo secondario. Esiste anche la RM biparametrica senza contrasto, in contesti selezionati.</li>
</ul>

<h2>2. Zona periferica: comanda la diffusione</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Punteggio</th><th>Diffusione (ADC e alto b)</th></tr></thead><tbody>
<tr><td class="cod">1</td><td>Normale</td></tr>
<tr><td class="cod">2</td><td>Ipointensità lineare o a cuneo in ADC e/o iperintensità lineare o a cuneo ad alto b</td></tr>
<tr><td class="cod">3</td><td>Area focale lievemente o moderatamente ipointensa in ADC e/o iso-lievemente iperintensa ad alto b</td></tr>
<tr><td class="cod">4</td><td>Area focale marcatamente ipointensa in ADC <b>e</b> marcatamente iperintensa ad alto b, &lt; 1,5 cm</td></tr>
<tr><td class="cod">5</td><td>Come 4 ma ≥ 1,5 cm, oppure estensione extraprostatica o invasione evidente</td></tr>
</tbody></table></div>
<p>Il <b>contrasto</b> serve solo qui: una DCE positiva (impregnazione precoce e focale corrispondente alla lesione) porta un <b>3 a 4</b>.</p>

<h2>3. Zona di transizione: comanda il T2</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Punteggio</th><th>T2</th></tr></thead><tbody>
<tr><td class="cod">1</td><td>Zona normale oppure nodulo rotondo completamente capsulato («nodulo tipico» di iperplasia)</td></tr>
<tr><td class="cod">2</td><td>Nodulo per lo più capsulato, oppure nodulo omogeneo circoscritto senza capsula («atipico»), oppure area omogenea lievemente ipointensa tra i noduli</td></tr>
<tr><td class="cod">3</td><td>Segnale eterogeneo con margini sfumati, o lesioni che non rientrano negli altri punteggi</td></tr>
<tr><td class="cod">4</td><td>Area lenticolare o non circoscritta, omogenea, moderatamente ipointensa («a carboncino»), &lt; 1,5 cm</td></tr>
<tr><td class="cod">5</td><td>Come 4 ma ≥ 1,5 cm, oppure estensione extraprostatica</td></tr>
</tbody></table></div>
<p>La diffusione può <b>alzare</b> il punteggio: un 2 diventa 3 se la diffusione vale 4 o 5; un 3 diventa 4 se la diffusione vale 5.</p>

<h2>4. Il referto</h2>
<ul>
<li>Volume della ghiandola (ellissoide) e densità del PSA (PSA diviso volume).</li>
<li>Fino a 4 lesioni, ognuna con sede secondo la mappa a settori, dimensione e punteggio; la lesione indice è quella con il punteggio più alto.</li>
<li>Estensione extraprostatica, vescicole seminali, linfonodi, ossa del bacino.</li>
<li>Qualità dell'esame (per esempio artefatti da gas rettale o protesi d'anca) se limita la lettura.</li>
</ul>

<h2>Errori frequenti</h2>
<ul>
<li>Usare il T2 per dare il punteggio nella zona periferica, o la diffusione nella zona di transizione.</li>
<li>Scambiare per tumore lo stroma fibromuscolare anteriore, la zona centrale (simmetrica, alla base) o le alterazioni dopo biopsia (emorragia iperintensa in T1).</li>
<li>Una prostatite può dare aree ipointense in ADC, di solito più diffuse o a cuneo.</li>
</ul>
""" + apri_casi("RM della prostata con PSA elevato, con e senza tumore: localizza le lesioni, assegna il PI-RADS e misura la ghiandola.",
    [("caso-tcia-022", "RM prostata: PSA elevato"), ("caso-tcia-030", "RM prostata: PSA moderatamente elevato in ghiandola piccola"),
     ("caso-tcia-039", "RM prostata: PSA lievemente elevato"), ("caso-tcia-040", "RM prostata: PSA 12 in ghiandola molto grande")]))

# ------------------------------------------------------------------ lombalgia in RM (29/11)
PAG["rm-lombare"] = dict(
 oggi="2026-11-29",
 titolo="RM lombare: ernia del disco, Pfirrmann, Modic e listesi — Quiz Radiologia",
 descr="RM del rachide lombare per specializzandi: nomenclatura del disco (bulging, protrusione, estrusione, sequestro), degenerazione di Pfirrmann, alterazioni di Modic, spondilolistesi e gradi di Meyerding, segni d'allarme. Con casi RM reali.",
 h1="RM lombare: ernia del disco, Pfirrmann, Modic e listesi",
 corpo=f"""<p class="sommario">La RM lombare è tra gli esami più richiesti per la lombalgia e la sciatalgia. Molti reperti degenerativi si trovano anche in persone senza sintomi: il referto deve descriverli con una <b>nomenclatura condivisa</b>, dire quali strutture nervose sono a contatto e mettere in evidenza ciò che cambia la gestione.</p>

<h2>1. Le sequenze</h2>
<ul>
<li><b>T1 e T2 sagittali</b>: allineamento, dischi, midollo osseo, canale.</li>
<li><b>T2 assiali</b> sui dischi: forami, recessi laterali, radici.</li>
<li><b>STIR</b> o T2 con soppressione del grasso: edema osseo (fratture, infiammazione, infezione). Il contrasto non serve di routine; si usa per infezioni, tumori e dopo intervento.</li>
</ul>

<h2>2. Il disco: degenerazione secondo Pfirrmann</h2>
<ul>
<li><b>Grado I–II</b>: disco omogeneo e iperintenso in T2, altezza normale, nucleo e anello ben distinti.</li>
<li><b>Grado III</b>: segnale intermedio, distinzione tra nucleo e anello meno netta.</li>
<li><b>Grado IV</b>: segnale ipointenso, distinzione persa, altezza normale o lievemente ridotta.</li>
<li><b>Grado V</b>: disco ipointenso e collassato.</li>
</ul>

<h2>3. Ernia del disco: le parole giuste</h2>
<ul>
<li><b>Bulging</b>: estensione del disco oltre i margini vertebrali su più di un quarto della circonferenza; non è un'ernia.</li>
<li><b>Protrusione</b>: ernia focale in cui la base è più larga della parte sporgente.</li>
<li><b>Estrusione</b>: in almeno un piano la parte sporgente è più larga della base, oppure il materiale migra in alto o in basso.</li>
<li><b>Sequestro</b>: frammento che ha perso continuità con il disco.</li>
<li>Sede: centrale, paracentrale (subarticolare), foraminale, extraforaminale. Indicare quale radice è a contatto o compressa e il grado di stenosi del canale e dei forami.</li>
</ul>

<h2>4. I piatti vertebrali: Modic</h2>
<div class="scorri"><table class="tab"><thead><tr><th>Tipo</th><th>T1</th><th>T2</th><th>Significato</th></tr></thead><tbody>
<tr><td class="cod">1</td><td>Ipointenso</td><td>Iperintenso</td><td>Edema e infiammazione; più spesso associato al dolore</td></tr>
<tr><td class="cod">2</td><td>Iperintenso</td><td>Iso-iperintenso</td><td>Sostituzione adiposa, cronico</td></tr>
<tr><td class="cod">3</td><td>Ipointenso</td><td>Ipointenso</td><td>Sclerosi ossea</td></tr>
</tbody></table></div>
<p>Attenzione: edema dei due piatti con disco iperintenso in T2 ed erosioni fa pensare a una <b>spondilodiscite</b>, non a un Modic 1.</p>

<h2>5. Spondilolistesi</h2>
<p>Scivolamento di una vertebra sulla sottostante. Gradi di <b>Meyerding</b> secondo la percentuale di scivolamento sul piatto sottostante: I fino al 25%, II 25–50%, III 50–75%, IV 75–100%, V oltre il 100% (spondiloptosi). Dire se è <b>degenerativa</b> (artrosi delle faccette, tipica in L4-L5) o <b>istmica</b> (lisi dell'istmo, tipica in L5-S1).</p>

<h2>Segni d'allarme da non perdere</h2>
<ul>
<li>Compressione della cauda equina da ernia voluminosa: va comunicata subito.</li>
<li>Infiltrazione del midollo osseo (metastasi, mieloma), fratture recenti, spondilodiscite, raccolte epidurali.</li>
</ul>
""" + apri_casi("Sei RM lombari sagittali T1 e T2, da normale a degenerazione diffusa: gradua i dischi, riconosci ernie, Modic e listesi.",
    [("caso-tcia-151", "Lombalgia in RM (1/6)"), ("caso-tcia-152", "Lombalgia in RM (2/6)"), ("caso-tcia-153", "Lombalgia in RM (3/6)"),
     ("caso-tcia-154", "Lombalgia in RM (4/6)"), ("caso-tcia-155", "Lombalgia in RM (5/6)"), ("caso-tcia-161", "Lombalgia in RM (6/6)")]))

# ------------------------------------------------------------------ RX torace (29/11)
PAG["rx-torace"] = dict(
 oggi="2026-11-29",
 titolo="Come leggere la radiografia del torace: metodo e segni — Quiz Radiologia",
 descr="Lettura sistematica della RX del torace per studenti e specializzandi: qualità dell'esame, indice cardiotoracico, segno della silhouette, consolidazione, versamento pleurico, pneumotorace, noduli, linee e tubi. Con casi reali.",
 h1="Come leggere la radiografia del torace",
 corpo=f"""<p class="sommario">La radiografia del torace è l'esame più eseguito e uno dei più difficili da leggere bene. Il segreto è un <b>metodo</b> sempre uguale, che obbliga a guardare tutte le strutture e non solo quella che attira l'occhio.</p>

<h2>1. Prima di guardare i polmoni: la qualità</h2>
<ul>
<li><b>Proiezione</b>: postero-anteriore (PA) in piedi o antero-posteriore (AP) a letto. In AP il cuore sembra più grande e il versamento si distribuisce in modo diverso.</li>
<li><b>Rotazione</b>: le estremità mediali delle clavicole devono essere equidistanti dai processi spinosi.</li>
<li><b>Inspirazione</b>: circa 6 archi costali anteriori o 9–10 posteriori sopra il diaframma.</li>
<li><b>Penetrazione</b>: i corpi vertebrali si intravedono dietro il cuore.</li>
</ul>

<h2>2. Un percorso fisso</h2>
<ul>
<li><b>Tubi e linee</b>: tubo endotracheale, catetere venoso centrale, sondino, drenaggi: dove finisce la punta?</li>
<li><b>Vie aeree</b>: trachea centrale o deviata, bronchi principali.</li>
<li><b>Mediastino e cuore</b>: <b>indice cardiotoracico</b> (diametro del cuore diviso diametro del torace) normale fino a 0,5 in PA; contorni, ili.</li>
<li><b>Polmoni</b>: confronto tra destra e sinistra, campo per campo.</li>
<li><b>Pleura e diaframma</b>: angoli costofrenici, aria sotto il diaframma.</li>
<li><b>Ossa e tessuti molli</b>, e infine le «zone nascoste»: apici, dietro il cuore, sotto il diaframma, ili.</li>
</ul>

<h2>3. I segni da conoscere</h2>
<ul>
<li><b>Segno della silhouette</b>: un'opacità a contatto con il cuore o il diaframma ne cancella il contorno. Il bordo destro del cuore scompare con il lobo medio, l'emidiaframma sinistro con il lobo inferiore sinistro.</li>
<li><b>Consolidazione</b>: opacità con <b>broncogramma aereo</b>, tipica della polmonite.</li>
<li><b>Atelettasia</b>: opacità con segni di perdita di volume (scissure spostate, ilo e diaframma attratti, mediastino spostato verso il lato).</li>
<li><b>Versamento pleurico</b>: angolo costofrenico smussato con menisco; in PA servono in genere almeno 200 mL, nella proiezione laterale ne bastano meno. A letto il versamento dà un velo diffuso.</li>
<li><b>Pneumotorace</b>: linea pleurica viscerale sottile senza trama polmonare all'esterno. In posizione supina si cerca il «solco profondo» (deep sulcus). Lo spostamento del mediastino verso il lato opposto fa pensare a un pneumotorace iperteso: è un'urgenza.</li>
<li><b>Nodulo</b>: opacità rotonda fino a 3 cm, sopra i 3 cm si parla di massa; va confrontata con gli esami precedenti e spesso completata con la TC.</li>
</ul>

<h2>Errori frequenti</h2>
<ul>
<li>Fermarsi al primo reperto («soddisfazione della ricerca») e perderne un secondo.</li>
<li>Leggere la cardiomegalia su una RX a letto in AP.</li>
<li>Non controllare la posizione di tubi e cateteri.</li>
<li>Non chiedere gli esami precedenti.</li>
</ul>
""" + apri_casi("RX del torace normali e patologiche, anche a letto e nel bambino: applica il metodo e trova tutti i reperti.",
    [("caso-tcia-166", "RX torace (1/6)"), ("caso-tcia-167", "RX torace (2/6)"), ("caso-tcia-168", "RX torace (3/6)"),
     ("caso-tcia-169", "RX torace (4/6)"), ("caso-tcia-170", "RX torace (5/6)"), ("caso-tcia-171", "RX torace (6/6)"),
     ("caso-tcia-176", "RX torace in un bambino con polmonite")]))


# ------------------------------------------------------------------ 6/12/2026: schede anche per medici non radiologi, studenti e TSRM
PAG["rx-torace-pronto-soccorso"] = dict(
 oggi="2026-12-06",
 titolo="RX del torace in Pronto soccorso: che cosa guardare e che cosa fare — Quiz Radiologia",
 descr="RX del torace per medici di Pronto soccorso, medici di famiglia e studenti: qualità dell'esame, lettura con ordine fisso, versamento, pneumotorace, polmonite, cardiomegalia, opacità lobare e quale esame chiedere dopo. Con casi reali.",
 h1="RX del torace in Pronto soccorso: che cosa guardare e che cosa fare",
 corpo=f"""<p class="sommario">La radiografia del torace è l'esame di imaging più richiesto. Non serve essere radiologi per leggerla bene: servono <b>un ordine fisso</b>, la conoscenza di pochi segni e la consapevolezza dei suoi <b>limiti</b>, per sapere quando chiedere un altro esame.</p>

<h2>1. Prima di guardare i polmoni: la qualità</h2>
<ul>
<li><b>Proiezione</b>: in piedi in PA il cuore è vicino al rivelatore e non è ingrandito; a letto in AP sembra più grande e il rapporto cardio-toracico non è affidabile.</li>
<li><b>Inspirazione</b>: circa 9-10 archi costali posteriori sopra il diaframma.</li>
<li><b>Rotazione</b>: i processi spinosi devono stare a metà tra le teste delle clavicole.</li>
</ul>

<h2>2. Un ordine fisso</h2>
<p>Trachea e mediastino, ili, polmoni confrontando destra e sinistra zona per zona, pleure e seni costofrenici, diaframma e aria sotto il diaframma, cuore, ossa e tessuti molli, dispositivi (tubi, cateteri, drenaggi). Poi le «zone nascoste»: apici, dietro il cuore, sotto le cupole.</p>

<h2>3. I quadri da riconoscere e che cosa fare</h2>
<div class="scorri"><table class="tab">
<tr><th>Quadro</th><th>Segni</th><th>Passo successivo</th></tr>
<tr><td>Versamento pleurico</td><td>Seno costofrenico cancellato, menisco</td><td>Ecografia: quantità, setti, guida alla toracentesi; cercare la causa</td></tr>
<tr><td>Pneumotorace</td><td>Linea pleurica sottile, nessuna trama all'esterno</td><td>Segni di tensione (mediastino spostato) = emergenza clinica; drenaggio secondo dimensioni e clinica</td></tr>
<tr><td>Polmonite</td><td>Consolidazione con broncogramma, segno della silhouette</td><td>Terapia secondo le linee guida; RX di controllo a 6-8 settimane nell'adulto a rischio</td></tr>
<tr><td>Cardiomegalia</td><td>Rapporto cardio-toracico &gt; 0,5 in PA</td><td>Ecocardiogramma per la causa</td></tr>
<tr><td>Opacità lobare nell'anziano</td><td>Lobo opaco, perdita di volume</td><td>TC con contrasto per escludere una massa ilare</td></tr>
<tr><td>Nodulo</td><td>Opacità rotonda ≤ 3 cm</td><td>Confronto con i precedenti, poi TC</td></tr>
</table></div>

<div class="nota">Una RX del torace normale non esclude l'<b>embolia polmonare</b>, una polmonite iniziale o una dissezione aortica: se il sospetto clinico resta, decide il quesito (angio-TC, ecografia, controllo). Per scegliere l'esame si possono usare le linee guida sull'appropriatezza (ESR iGuide, ACR Appropriateness Criteria) e le linee guida italiane per la diagnostica per immagini.</div>
""" + apri_casi("Il percorso «RX del torace per il medico di Pronto soccorso»: per ogni caso, che cosa vedi e che cosa fai.",
    [("caso-tcia-166", "RX torace normale"), ("caso-tcia-167", "Versamento pleurico"), ("caso-tcia-168", "Cardiomegalia"),
     ("caso-tcia-171", "Pneumotorace con drenaggio"), ("caso-tcia-176", "Polmonite retrocardiaca nel bambino"), ("caso-tcia-170", "Opacità del lobo superiore destro")]))

PAG["tc-encefalo-pronto-soccorso"] = dict(
 oggi="2026-12-06",
 titolo="TC dell'encefalo in urgenza per il medico non radiologo — Quiz Radiologia",
 descr="TC dell'encefalo senza contrasto in urgenza per medici di Pronto soccorso, neurologi e studenti: sangue sì o no, ictus ischemico e ASPECTS, ematoma subdurale ed epidurale, emorragia subaracnoidea e che cosa fare dopo. Con casi.",
 h1="TC dell'encefalo in urgenza: le decisioni che seguono l'esame",
 corpo=f"""<p class="sommario">Nell'urgenza neurologica la TC senza contrasto risponde prima di tutto a una domanda: <b>c'è sangue?</b> La risposta cambia il percorso del paziente, per questo chi chiede l'esame deve sapere che cosa aspettarsi.</p>

<h2>1. Densità da conoscere</h2>
<ul>
<li>Sangue acuto: <b>bianco</b> (circa 50-80 HU), più denso del cervello (30-40 HU).</li>
<li>Ischemia: <b>scura</b> e sfumata, spesso visibile solo dopo alcune ore.</li>
<li>Liquor e cisterne: neri; se diventano bianchi c'è sangue subaracnoideo.</li>
</ul>

<h2>2. I quadri e le decisioni</h2>
<div class="scorri"><table class="tab">
<tr><th>Quadro</th><th>Segni</th><th>Che cosa fare</th></tr>
<tr><td>Emorragia intraparenchimale</td><td>Area bianca nel parenchima</td><td>Niente trombolisi; pressione, coagulazione, neurologo/neurochirurgo</td></tr>
<tr><td>Ictus ischemico</td><td>Nastro insulare perso, corteccia ipodensa; ASPECTS</td><td>Angio-TC subito per l'occlusione di un grosso vaso (trombectomia)</td></tr>
<tr><td>Ematoma subdurale</td><td>Raccolta a semiluna, attraversa le suture</td><td>Antagonizzare gli anticoagulanti, neurochirurgo</td></tr>
<tr><td>Ematoma epidurale</td><td>Raccolta biconvessa, non attraversa le suture</td><td>Neurochirurgo in urgenza</td></tr>
<tr><td>Emorragia subaracnoidea</td><td>Sangue nelle cisterne della base</td><td>Angio-TC per l'aneurisma, neurochirurgo</td></tr>
</table></div>

<div class="nota">Nell'anziano in terapia anticoagulante anche un trauma cranico minore richiede la TC. Nella cefalea «a rombo di tuono» una TC negativa entro 6 ore è molto rassicurante; oltre, se il sospetto resta, si valuta la rachicentesi.</div>
""" + apri_casi("Il percorso «TC dell'encefalo in urgenza»: quattro casi simulati per la didattica, con la domanda «che cosa fai adesso».",
    [("caso-tcia-177", "Emorragia del putamen"), ("caso-tcia-181", "Ictus ischemico al risveglio"),
     ("caso-tcia-182", "Ematoma subdurale in anticoagulata"), ("caso-tcia-183", "Emorragia subaracnoidea")]))

PAG["qualita-immagine-tsrm"] = dict(
 oggi="2026-12-06",
 titolo="Qualità dell'immagine, protocolli e dose: guida per tecnici di radiologia (TSRM) — Quiz Radiologia",
 descr="Per tecnici di radiologia e studenti TSRM: criteri di qualità della RX del torace e della mammografia, rumore e dose in TC, angio-TC polmonare con bolus tracking, sicurezza e protocolli in RM, classe di dose. Con casi reali.",
 h1="Qualità dell'immagine, protocolli e dose: guida per TSRM",
 corpo=f"""<p class="sommario">La diagnosi comincia dall'acquisizione. Un'immagine ben fatta, con la dose giusta per il quesito, è il lavoro del <b>tecnico sanitario di radiologia medica</b>: questa scheda riassume i criteri da controllare in ogni esame.</p>

<h2>1. RX del torace</h2>
<ul>
<li>PA in piedi, distanza fuoco-rivelatore di circa 180 cm, alto kV.</li>
<li>Inspirazione adeguata (9-10 archi posteriori), nessuna rotazione, scapole fuori dai campi polmonari, campi interi dagli apici ai seni costofrenici, marcatore di lato.</li>
<li>Laterale: lato sinistro al rivelatore, braccia sollevate. Ogni proiezione in più va giustificata dal quesito.</li>
</ul>

<h2>2. Mammografia</h2>
<ul>
<li>CC e MLO: nella MLO il pettorale arriva all'altezza del capezzolo e si vede il solco sottomammario; capezzolo di profilo; nessuna piega.</li>
<li>La compressione riduce spessore, dose, diffusione e sfocatura. La dose si esprime come dose ghiandolare media.</li>
</ul>

<h2>3. TC: dose e rumore</h2>
<ul>
<li>Il rumore cresce come 1/√dose. I compiti ad <b>alto contrasto</b> (noduli polmonari, calcoli, ossa) tollerano dosi basse; quelli a <b>basso contrasto</b> (lesioni epatiche) no.</li>
<li>Modulazione automatica della corrente, ricostruzioni iterative validate, filtro duro e strato sottile per il polmone, filtro morbido per i tessuti molli.</li>
<li>Angio-TC polmonare: bolus tracking sul tronco della polmonare, flusso alto con lavaggio di fisiologica, strato di circa 1 mm, MPR e MIP.</li>
<li>Il CTDIvol e il DLP descrivono la dose dell'apparecchio; i livelli diagnostici di riferimento servono a ottimizzare, non sono limiti per il singolo paziente.</li>
</ul>

<h2>4. RM</h2>
<ul>
<li>Prima di tutto la sicurezza: questionario, dispositivi impiantati, corpi estranei metallici, claustrofobia.</li>
<li>Protocollo adattato al quesito; nella RM cardiaca sincronizzazione ECG, apnee ripetibili e assi corretti.</li>
</ul>

<div class="nota">In Italia il referto degli esami con radiazioni ionizzanti riporta la <b>classe di dose</b> (da I a IV), secondo l'art. 161 del D.Lgs. 101/2020 e le raccomandazioni intersocietarie AIFM-AIMN-AINR-SIRM (2020).</div>
""" + apri_casi("Il percorso «Qualità dell'immagine, protocolli e dose»: domande sull'acquisizione, non sulla diagnosi.",
    [("caso-tcia-166", "RX torace PA"), ("caso-tcia-175", "RX torace PA e laterale"), ("caso-tcia-002", "Mammografia CC e MLO"),
     ("caso-tcia-090", "TC addome: dose piena e dose al 25%"), ("caso-tcia-091", "TC torace: dose al 10%"), ("caso-tcia-048", "Angio-TC polmonare"),
     ("caso-tcia-151", "RM lombare"), ("caso-tcia-071", "RM cardiaca")]))

ORDINE = [("bi-rads","BI-RADS in mammografia ed ecografia"),("figo-cervice","Stadiazione FIGO della cervice in RM"),("embolia-polmonare","Embolia polmonare in angio-TC"),("dissezione-aortica","Dissezione aortica in angio-TC"),("fratture-polso-bambino","Fratture del polso nel bambino"),("fratture-femore-prossimale","Fratture del femore prossimale"),("massa-cerebrale-rm","Massa cerebrale in RM: metastasi o glioma?"),("tc-encefalo-urgenza","TC dell'encefalo in urgenza"),("nodulo-polmonare","Nodulo polmonare: Fleischner e Lung-RADS"),("rx-torace","Come leggere la RX del torace"),("pi-rads","PI-RADS nella RM della prostata"),("rm-lombare","RM lombare: ernia, Pfirrmann, Modic")]
ORDINE += [("rx-torace-pronto-soccorso","RX del torace in Pronto soccorso"),("tc-encefalo-pronto-soccorso","TC dell'encefalo per il medico non radiologo"),("qualita-immagine-tsrm","Qualità dell'immagine per TSRM")]   # 6/12
for slug, p in PAG.items():
    altre = [(s,t) for s,t in ORDINE if s != slug]
    open(f"{slug}.html","w").write(pagina(slug, p["titolo"], p["descr"], p["h1"], p["corpo"], oggi=p.get("oggi", "2026-11-26"), altre=altre))

# indice
voci = "".join(f'<li><a href="{s}.html"><b>{html.escape(PAG[s]["h1"])}</b></a><br><span class="muto">{html.escape(PAG[s]["descr"])}</span></li>' for s,_ in ORDINE)
corpo_i = f"""<p class="sommario">Schede di ripasso per specializzandi, studenti di medicina, medici di altre specialità e tecnici di radiologia (TSRM), ognuna collegata a un percorso di casi reali da risolvere nel visualizzatore DICOM di <a href="/">radio-quiz.it</a>.</p>
<ul>{voci}</ul>
<div class="prova"><b>Allenati sui casi.</b> Oltre 170 casi di TC, RM, radiografia, ecografia, mammografia e vetrini digitali, con domande a scelta multipla e discussione. Gratuito e open source.<br><a class="btn" href="/">Vai a radio-quiz.it</a></div>"""
ix = pagina("index", "Argomenti di radiologia: schede di ripasso — Quiz Radiologia", "Schede di ripasso di radiologia per specializzandi: BI-RADS, stadiazione FIGO della cervice in RM, embolia polmonare e dissezione aortica in angio-TC, fratture del polso nel bambino e del femore prossimale, massa cerebrale in RM, TC dell'encefalo in urgenza, nodulo polmonare, RX del torace, PI-RADS, RM lombare. Ciascuna con casi reali da risolvere.", "Argomenti di radiologia: schede di ripasso", corpo_i)
ix = ix.replace('https://radio-quiz.it/argomenti/index.html','https://radio-quiz.it/argomenti/').replace('<p class="muto">Altri argomenti:  · <a href="/argomenti/">tutti</a></p>\n','')
open("index.html","w").write(ix)
print("ok")
