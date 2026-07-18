FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY dist/ ./dist/
COPY web/ ./web/

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "dist/server.js"]
