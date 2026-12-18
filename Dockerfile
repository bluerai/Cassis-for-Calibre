FROM node:24-alpine
RUN apk upgrade --no-cache && apk add --no-cache tzdata

RUN mkdir -p /app;\
  mkdir -p /home/node/apphome;\
  chown -R node:node /app /home/node

USER node
WORKDIR /home/node/apphome

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci
ADD --chown=node:node . .

ENV HTTPS_PORT=443

ENV CASSIS_BOOKS=/books
ENV CASSIS_METADATA=/books/metadata.db

ENV CASSIS_CACHE=/app/CACHE
ENV CASSIS_CONFIG=/app/.secrets
ENV CASSIS_LOGS=/app/logs 

ENV CASSIS_KEYFILE=key.pem
ENV CASSIS_CERTFILE=cert.pem

HEALTHCHECK --interval=60m --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "const port=Number(process.env.HTTPS_PORT)||443;require('https').get({hostname:'127.0.0.1',port,path:'/api/health/',rejectUnauthorized:false},(r)=>{let s='';r.on('data',(d)=>s+=d);r.on('end',()=>{if(r.statusCode!==200)process.exit(1);try{const b=JSON.parse(s);process.exit(b.healthy===true?0:1)}catch(e){process.exit(1)}})}).on('error',()=>process.exit(1))"

CMD [ "node", "server.js" ]