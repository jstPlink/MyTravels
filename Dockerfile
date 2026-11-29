FROM node:24-alpine

WORKDIR /app
# Il server usa solo le librerie di Node: nessun "npm install".
COPY server ./server
COPY www ./www

ENV NODE_ENV=production PORT=8080 DATA_DIR=/data
RUN mkdir -p /data && chown node:node /data
VOLUME /data
USER node
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD wget -q -O /dev/null "http://127.0.0.1:$PORT/healthz" || exit 1

CMD ["node", "server/server.js"]
