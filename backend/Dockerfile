# thread-it backend (Express + Socket.IO), deployed on Railway
# Railway builds this from the backend/ folder and passes PORT; server.js listens on it

FROM node:24-alpine

WORKDIR /app
ENV NODE_ENV=production

# install first (only re-runs when the package files change), without the dev dependencies
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

EXPOSE 4000
CMD ["node", "src/server.js"]
