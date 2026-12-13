FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node package.json server.js style.css ./
RUN mkdir /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production DATA_DIR=/app/data PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
