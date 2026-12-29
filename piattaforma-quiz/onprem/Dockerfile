# Quiz Radiologia on premise. Si costruisce dalla cartella piattaforma-quiz:
#   docker compose -f onprem/docker-compose.yml up -d --build
# 9/12/2026: base Debian 13 (trixie) invece di 12: nella 1.465 restavano 2 vulnerabilità critiche e 13 gravi in pacchetti di
# Debian 12 senza correzione per quel rilascio (glibc, zlib, pam…), diverse corrette solo in Debian 13. Poi gli aggiornamenti
# di sicurezza al momento della costruzione (l'immagine di base può essere indietro).
FROM node:22-trixie-slim
RUN apt-get update && apt-get upgrade -y --no-install-recommends && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY onprem/package.json onprem/package-lock.json ./onprem/
RUN cd onprem && npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY cloud/api ./cloud/api
COPY cloud/lib/stack.mjs ./cloud/lib/stack.mjs
COPY cloud/web ./cloud/web
COPY onprem/server.mjs onprem/senza-casi.mjs onprem/magazzino-pg.mjs onprem/ad.mjs onprem/pacs.mjs onprem/prova-installazione.mjs onprem/scarica-modello-referto.mjs onprem/scarica-eta-ossea.mjs onprem/scarica-coronarie.mjs onprem/vulnerabilita.mjs ./onprem/
# 9/12/2026: inventario dei componenti (librerie del server e del browser, pacchetti Debian) per il controllo delle
# vulnerabilità note (onprem/vulnerabilita.mjs, GET /vulnerabilita)
RUN node onprem/vulnerabilita.mjs --inventario > /app/inventario.json && node -e "const i=require('/app/inventario.json');if(i.componenti.length<100)process.exit(1)"
# permessi dei file indipendenti da quelli della copia di lavoro (solo lettura per tutti, scrittura solo in /dati)
RUN chmod -R a+rX,go-w /app && mkdir -p /dati/casi /dati/backup /dati/modello-referto /dati/eta-ossea /dati/coronarie && chown -R node:node /dati
# versione dell'immagine (la passa il workflow onpremise): il server la confronta con l'ultimo rilascio pubblico
ARG VERSIONE_ONPREM=sviluppo
ENV NODE_ENV=production PORTA=8080 CARTELLA_CASI=/dati/casi CARTELLA_BACKUP=/dati/backup VERSIONE_ONPREM=${VERSIONE_ONPREM}
USER node
EXPOSE 8080
VOLUME ["/dati"]
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://localhost:8080/salute').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "onprem/server.mjs"]
