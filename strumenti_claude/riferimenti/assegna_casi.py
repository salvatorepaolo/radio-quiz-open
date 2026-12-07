# assegna_casi.py (7/12/2026): assegna a ogni caso visibile le linee guida e la letteratura (biblioteca_casi.py) e le scrive
# nel campo «riferimenti» di caso.json (mostrato agli studenti dopo la risposta). Rilanciabile: sostituisce il campo.
import os,sys,json,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from biblioteca_casi import L
CF='/Volumes/Caloggero/piattaforma-quiz/casi-free/'
G={ # gruppi riusati
 'POLMONE_NODULO':['aiom_polmone','fleischner2017','fleischner_misura','bts_nodi','lungrads','nlst','nelson','lidc'],
 'POLMONE_TUMORE':['aiom_polmone','fleischner2017','iaslc9','who_torace','nlst'],
 'RENE_MASSA':['aiom_rene','eau_rcc','bosniak2019','acr_rene_incidentale','who_urinario','isup_rene'],
 'RENE_RM':['aiom_rene','eau_rcc','cclS','bosniak2019','who_urinario','isup_rene'],
 'PROSTATA':['aiom_prostata','eau_prostata','pirads21','precision','isup2014'],
 'CERVICE':['aiom_cervice','esgo_cervice','figo2018','esur_cervice'],
 'GLIOMA':['aiom_gliomi','who_cns5','eano_gliomi','rano2','btip','remind'],
 'META_ENCEFALO':['aiom_gliomi','eano_metastasi','rano2','btip','remind'],
 'SCHWANNOMA':['eano_schwannoma','who_cns5'],
 'HCC':['aiom_hcc','easl_hcc','lirads','lirads2018'],
 'CEUS':['aiom_hcc','efsumb_ceus','lirads','easl_hcc'],
 'META_FEGATO':['aiom_colon','esmo_crc_met','recist'],
 'COVID_TC':['covid_rsna','covid_fleischner','glossario'],
 'COVID_RX':['covid_fleischner','covid_rx','glossario'],
 'EP':['esc_ep','qanadli','glossario'],
 'DISSEZIONE':['esc_aorta2024','acc_aha_aorta','svs_dissezione'],
 'AAA':['esc_aorta2024','esvs_aaa','acc_aha_aorta'],
 'CORONARIE':['esc_sca2023','esc_ccs2024','cadica'],
 'FERRO':['tif','aha_ferro','anderson_t2s','wood_lic','scmr_postproc'],
 'MAMMO':['aiom_mammella','gisma','ecibc','birads','perry2008'],
 'MAMMO_ECO':['aiom_mammella','birads','stavros'],
 'MAMMO_RM':['aiom_mammella','birads','eusobi_mri','mann_mri','kuhl1999'],
 'MAMMO_VETRINO':['aiom_mammella','siapec','iccr','asco_cap_er','ikwg_ki67'],
 'SARCOMA':['aiom_sarcomi','esmo_sarcomi','essr_tessuti'],
 'METASTASI_RACHIDE':['esmo_osso','sins','recist'],
 'MIELOMA':['imwg_criteri','imwg_imaging','myrads','esmo_osso'],
 'POLSO_PED':['ao_ota','nice_fratture','grazped'],
 'FRATTURA':['ao_ota','nice_fratture','fracatlas'],
 'DISCO':['disco_nomenclatura','pfirrmann','modic','nice_lombalgia','acr_ac','spider'],
 'ETA_OSSEA':['aifa_nota39','grs_bassa_statura','greulich','rsna_eta_ossea'],
 'FETO':['sieog','isuog_biometria','hadlock','intergrowth','hc18'],
 'RX_TORACE':['glossario','acr_ac','nih_cxr'],
 'PET_LINFOMA':['aiom_linfomi','lugano','barrington','eanm_fdg'],
 'ICTUS':['isospread','aha_ictus','eso_trombolisi','aspects'],
 'STOMACO':['aiom_stomaco','esmo_stomaco','who_digestivo'],
}
M={
'caso-tcia-001':['POLMONE_NODULO'],'caso-tcia-005':['POLMONE_TUMORE','fleischner_misura'],'caso-tcia-025':['POLMONE_NODULO','iaslc9','who_torace'],'caso-tcia-026':['POLMONE_TUMORE'],
'caso-tcia-034':['POLMONE_NODULO','dlgs101'],'caso-tcia-035':['fleischner2017','recist','glossario'],'caso-tcia-036':['POLMONE_NODULO'],'caso-tcia-041':['fleischner2017','lungrads','lidc'],'caso-tcia-042':['fleischner2017','glossario','lidc'],
'caso-tcia-043':['ipf2022','fleischner_uip','glossario'],'caso-tcia-047':['ers_bronchiectasie','glossario'],
'caso-tcia-091':['POLMONE_NODULO','dlgs101','ldct_mayo'],'caso-tcia-092':['POLMONE_NODULO','dlgs101','ldct_mayo'],
'caso-tcia-110':['aiom_polmone','lungrads','fleischner2017','iaslc9','nlst','nelson'],'caso-tcia-111':['aiom_polmone','lungrads','fleischner2017','nlst','nelson'],
'caso-tcia-112':['lungrads','cac_scct','cacdrs','esc_ccs2024','nlst'],
'caso-tcia-012':['aiom_polmone','esmo_microcitoma','eanm_fdg','iaslc9'],
'caso-tcia-002':['MAMMO','ikwg_ki67','asco_cap_er'],'caso-tcia-006':['MAMMO'],'caso-tcia-113':['MAMMO'],'caso-tcia-117':['MAMMO'],'caso-tcia-121':['MAMMO'],'caso-tcia-122':['MAMMO','stavros'],'caso-tcia-123':['MAMMO'],'caso-tcia-143':['MAMMO','asco_cap_er'],
'caso-tcia-055':['MAMMO_RM'],'caso-tcia-056':['MAMMO_RM'],'caso-tcia-147':['MAMMO_RM','asco_cap_er'],
'caso-tcia-156':['MAMMO_ECO'],'caso-tcia-157':['MAMMO_ECO'],'caso-tcia-158':['MAMMO_ECO'],'caso-tcia-159':['MAMMO_ECO'],'caso-tcia-160':['MAMMO_ECO'],
'caso-tcia-165':['MAMMO_VETRINO'],'caso-tcia-186':['MAMMO_VETRINO'],'caso-tcia-187':['MAMMO_VETRINO'],
'caso-tcia-003':['RENE_MASSA','kits'],'caso-tcia-007':['RENE_MASSA'],'caso-tcia-008':['RENE_MASSA'],'caso-tcia-027':['RENE_MASSA'],'caso-tcia-028':['RENE_MASSA'],
'caso-tcia-029':['aiom_rene','eau_utuc','who_urinario'],'caso-tcia-031':['RENE_MASSA'],
'caso-tcia-067':['RENE_MASSA','kits'],'caso-tcia-068':['RENE_MASSA','kits'],'caso-tcia-069':['RENE_MASSA','kits'],'caso-tcia-077':['RENE_MASSA','kits'],'caso-tcia-078':['RENE_MASSA','kits'],'caso-tcia-088':['RENE_MASSA','recist'],
'caso-tcia-079':['RENE_RM'],'caso-tcia-080':['RENE_RM'],'caso-tcia-081':['RENE_RM'],'caso-tcia-084':['RENE_RM'],'caso-tcia-085':['RENE_RM'],'caso-tcia-086':['RENE_RM'],'caso-tcia-087':['RENE_RM'],'caso-tcia-089':['RENE_RM'],
'caso-tcia-141':['aiom_rene','who_urinario','isup_rene','iccr','siapec'],
'caso-tcia-009':['ese_surrene','acr_surrene'],
'caso-tcia-004':['HCC'],'caso-tcia-128':['HCC'],'caso-tcia-129':['HCC'],'caso-tcia-044':['CEUS'],'caso-tcia-124':['CEUS'],'caso-tcia-125':['efsumb_ceus','lirads','esmo_biliare'],
'caso-tcia-145':['efsumb_ceus','wses_iai'],'caso-tcia-105':['efsumb_ceus','esmo_melanoma','aiom_melanoma'],'caso-tcia-131':['efsumb_ceus','esmo_crc_met'],
'caso-tcia-021':['META_FEGATO'],'caso-tcia-090':['META_FEGATO','dlgs101','ldct_mayo'],'caso-tcia-037':['easl_benigni','acr_ac'],'caso-tcia-038':['META_FEGATO','easl_benigni'],
'caso-tcia-139':['who_digestivo','easl_hcc','iccr','siapec'],
'caso-tcia-023':['aiom_pancreas','esmo_pancreas','pdac_template'],'caso-tcia-146':['aiom_pancreas','esmo_pancreas','pdac_template'],
'caso-tcia-190':['aisp_pancreatite','atlanta','iap_apa'],'caso-tcia-191':['easl_calcoli','tokyo2018'],'caso-tcia-192':['bologna_occlusione','acr_ac'],
'caso-tcia-103':['wses_iai','acr_ac'],'caso-tcia-100':['aast2018','wses_milza'],
'caso-tcia-024':['STOMACO'],'caso-tcia-126':['STOMACO'],'caso-tcia-127':['STOMACO'],'caso-tcia-130':['aiom_stomaco','esmo_stomaco','esmo_esofago'],'caso-tcia-135':['aiom_esofago','esmo_esofago'],
'caso-tcia-138':['aiom_colon','esmo_colon','who_digestivo','iccr','siapec'],
'caso-tcia-134':['aiom_vescica','eau_mibc','virads'],'caso-tcia-195':['aiom_vescica','eau_mibc','virads'],
'caso-tcia-022':['PROSTATA'],'caso-tcia-030':['PROSTATA'],'caso-tcia-039':['PROSTATA'],'caso-tcia-040':['PROSTATA'],
'caso-tcia-011':['aiom_prostata','eau_prostata','esmo_osso','sins'],'caso-tcia-053':['aiom_prostata','eau_prostata','psma_eanm','promise'],
'caso-tcia-018':['CERVICE'],'caso-tcia-019':['CERVICE'],'caso-tcia-032':['CERVICE'],'caso-tcia-033':['CERVICE'],
'caso-tcia-132':['aiom_endometrio','esgo_endometrio','figo2023','esur_endometrio'],
'caso-tcia-013':['aiom_ovaio','esgo_ovaio','esur_ovaio','recist'],
'caso-tcia-082':['esur_endometriosi','eshre_endometriosi','orads_mri'],'caso-tcia-083':['esur_endometriosi','eshre_endometriosi','orads_mri'],
'caso-tcia-162':['FETO'],'caso-tcia-163':['FETO'],'caso-tcia-164':['FETO'],
'caso-tcia-020':['SCHWANNOMA'],'caso-tcia-064':['SCHWANNOMA'],'caso-tcia-194':['SCHWANNOMA'],
'caso-tcia-057':['GLIOMA'],'caso-tcia-059':['GLIOMA'],'caso-tcia-060':['GLIOMA'],'caso-tcia-063':['GLIOMA'],'caso-tcia-065':['GLIOMA'],'caso-tcia-066':['GLIOMA'],'caso-tcia-178':['GLIOMA'],'caso-tcia-179':['GLIOMA'],'caso-tcia-180':['GLIOMA'],
'caso-tcia-058':['META_ENCEFALO'],'caso-tcia-061':['META_ENCEFALO','esmo_melanoma'],'caso-tcia-062':['META_ENCEFALO'],
'caso-tcia-137':['who_cns5','eano_gliomi','iccr','siapec'],
'caso-tcia-184':['who_cns5','eano_gliomi','eano_metastasi','btip'],'caso-tcia-185':['rano2','eano_gliomi','btip'],
'caso-tcia-177':['aha_ich','abc2','isospread'],'caso-tcia-181':['ICTUS'],'caso-tcia-193':['ICTUS','wakeup'],
'caso-tcia-182':['btf_tbi','canadian_head'],'caso-tcia-183':['aha_esa','ottawa_esa'],
'caso-tcia-010':['COVID_TC'],'caso-tcia-014':['COVID_TC','esc_ep'],'caso-tcia-072':['COVID_RX'],'caso-tcia-073':['COVID_RX','ards_berlino','bts_pleura'],'caso-tcia-142':['COVID_RX','ards_berlino'],'caso-tcia-175':['COVID_RX'],
'caso-tcia-048':['EP'],'caso-tcia-049':['EP'],'caso-tcia-052':['EP'],
'caso-tcia-166':['RX_TORACE'],'caso-tcia-167':['RX_TORACE','bts_pleura'],'caso-tcia-168':['RX_TORACE'],'caso-tcia-169':['RX_TORACE','fleischner2017','bts_nodi'],'caso-tcia-170':['RX_TORACE','aiom_polmone','cap_ats'],
'caso-tcia-171':['RX_TORACE','bts_pleura'],'caso-tcia-176':['cap_ats','glossario'],'caso-tcia-196':['cap_pediatrica','glossario'],
'caso-tcia-101':['ao_ota','acr_ac'],
'caso-tcia-102':['DISSEZIONE'],'caso-tcia-118':['DISSEZIONE'],'caso-tcia-119':['DISSEZIONE'],'caso-tcia-120':['DISSEZIONE'],'caso-tcia-188':['AAA'],'caso-tcia-200':['AAA'],
'caso-tcia-114':['CORONARIE'],'caso-tcia-115':['CORONARIE'],'caso-tcia-116':['CORONARIE','minoca'],
'caso-tcia-070':['esc_valvole','scmr_protocolli','scmr_postproc'],'caso-tcia-071':['scmr_protocolli','scmr_postproc'],
'caso-tcia-108':['FERRO'],'caso-tcia-109':['FERRO'],'caso-tcia-148':['FERRO'],'caso-tcia-149':['FERRO'],'caso-tcia-150':['FERRO'],
'caso-tcia-045':['PET_LINFOMA'],'caso-tcia-050':['PET_LINFOMA'],'caso-tcia-144':['PET_LINFOMA'],'caso-tcia-046':['eanm_fdg'],
'caso-tcia-051':['aiom_melanoma','esmo_melanoma','eanm_fdg','percist'],
'caso-tcia-107':['ahuja_linfonodi','acr_ac'],'caso-tcia-133':['it_tiroide','ata2015','eutirads','acr_tirads'],'caso-tcia-136':['it_tiroide','who_tiroide','iccr','siapec'],
'caso-tcia-140':['who_torace','aiom_polmone','iccr','siapec'],
'caso-tcia-015':['SARCOMA'],'caso-tcia-016':['SARCOMA'],'caso-tcia-017':['SARCOMA'],
'caso-tcia-054':['METASTASI_RACHIDE','aiom_polmone'],'caso-tcia-074':['METASTASI_RACHIDE','aiom_rene'],'caso-tcia-075':['METASTASI_RACHIDE','aiom_rene'],'caso-tcia-076':['METASTASI_RACHIDE','aiom_rene'],
'caso-tcia-104':['MIELOMA'],'caso-tcia-106':['MIELOMA'],
'caso-tcia-094':['POLSO_PED'],'caso-tcia-095':['POLSO_PED'],'caso-tcia-096':['POLSO_PED'],'caso-tcia-097':['POLSO_PED'],
'caso-tcia-098':['snlg_femore','nice_femore','ao_ota','fracatlas'],'caso-tcia-099':['FRATTURA'],'caso-tcia-172':['FRATTURA'],'caso-tcia-173':['FRATTURA'],'caso-tcia-174':['FRATTURA'],
'caso-tcia-151':['DISCO'],'caso-tcia-152':['DISCO'],'caso-tcia-153':['DISCO'],'caso-tcia-154':['DISCO'],'caso-tcia-155':['DISCO'],'caso-tcia-161':['DISCO'],

}
def espandi(ks):
    out=[]
    for k in ks:
        for x in (G[k] if k in G else [k]):
            if x not in out: out.append(x)
    return out
ORD={'n':0,'i':1,'l':2}
def per_caso(c):
    i=c['id']
    ti=c.get('titolo_interno','')
    if i in M: ks=espandi(M[i])
    # casi a licenza non commerciale (solo sul sito gratuito): regole sul contenuto, senza ID, perché la copia pubblica
    # del codice non deve citarli (togli_casi_nc.py)
    elif ti.startswith('Età ossea'): ks=espandi(['ETA_OSSEA']+(['gnrh_consenso'] if 'pubertà iniziata' in ti else []))
    elif 'ppendic' in ti: ks=['wses_appendicite','acr_ac']
    elif i.startswith('caso-scr2-'): ks=['aiom_mammella','gisma','min_screening','ecibc','birads','eusobi_dense','eusobi_mri','mann_mri','ea1141']
    elif i.startswith('caso-scr-'):
        f=json.dumps(c.get('fonte',''))+json.dumps(c.get('screening',{}).get('fonte',''))+c.get('titolo_interno','')
        ks=['gisma','min_screening','ecibc','birads','perry2008']+(['eusobi_dense','dense_trial','ea1141'] if 'EA1141' in f else [])+(['cmmd'] if 'CMMD' in f else [])
    else: return None
    for k in ks: assert k in L,(i,k)
    ks=sorted(ks,key=lambda k:ORD[L[k][0]])
    return [{'tipo':L[k][0],'testo':L[k][1],**({'doi':L[k][2]} if L[k][2] else {}),**({'url':L[k][3]} if L[k][3] else {})} for k in ks]
if __name__=='__main__':
    scrivi='--scrivi' in sys.argv; manca=[]; n=0
    for f in sorted(glob.glob(CF+'*/caso.json')):
        c=json.load(open(f))
        if c.get('visibile')==False: continue
        r=per_caso(c)
        if r is None: manca.append(c['id']); continue
        n+=1
        if scrivi and c.get('riferimenti')!=r:
            c['riferimenti']=r; json.dump(c,open(f,'w'),ensure_ascii=False,indent=1)
    print('casi con riferimenti',n,'senza',manca)
