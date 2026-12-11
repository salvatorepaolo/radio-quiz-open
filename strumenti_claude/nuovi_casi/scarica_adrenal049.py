from idc_index import index
c=index.IDCClient()
S=['1.3.6.1.4.1.14519.5.2.1.228575548890827098692485146666030410461','1.3.6.1.4.1.14519.5.2.1.26926380718070738631210641081153528185','1.3.6.1.4.1.14519.5.2.1.58253819605996284787576972093915808920']
c.download_from_selection(seriesInstanceUID=S, downloadDir='/Volumes/Caloggero/_nuovi_grezzi/adrenal/049'); print('FINE')
