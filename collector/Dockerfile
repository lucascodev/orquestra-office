# Pinned by digest so every build runs the same image; Dependabot moves the tag and the digest together.
FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54
WORKDIR /app
COPY package.json ./
COPY src ./src
ENV NODE_ENV=production PORT=8420 OFFICE_HOST=0.0.0.0 WEB_DIR=/app/web DATA_DIR=/data OFFICE_SECRET_FILE=/run/secrets/office_secret CLAUDE_PROJECTS_DIR=/claude-projects OFFICE_ATTACHMENTS_DIR=/attachments
# The code stays owned by root, so the collector cannot change it; only /data is its own to write.
RUN mkdir -p /data /app/web && chown node:node /data
USER node
EXPOSE 8420
VOLUME ["/data"]
# A collector that stops answering shows as unhealthy in `docker ps`; Docker does not restart it for that alone.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:8420/health', { signal: AbortSignal.timeout(4000) }).then((res) => process.exit(res.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "src/main.js"]
