# Lingua Academy: learner app + owner dashboard. Needs Node 22.5+ (node:sqlite), ffmpeg (voice) and python edge-tts (fallback voice).
FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg python3 python3-pip && pip3 install --no-cache-dir --break-system-packages edge-tts && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production PORT=10000
EXPOSE 10000
CMD ["node", "--no-warnings", "server/server.mjs"]
