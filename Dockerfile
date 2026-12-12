FROM node:20 AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY app ./app

FROM node:20
WORKDIR /app
COPY --from=builder /app .
USER node
EXPOSE 3000
CMD [ "node", "app/index.js" ]
