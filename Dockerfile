# PDFSprocket production image.
#
# Single Node service that serves BOTH the prerendered site (apps/web/dist)
# and the JSON API (apps/api/dist) on one port. It also installs the optional
# native binaries the heavier tools need (Ghostscript, qpdf, LibreOffice,
# ocrmypdf/tesseract) so those tools report as AVAILABLE. Tools whose
# dependency is not installed stay hidden/disabled automatically.
#
# Build (bake the real domain into canonical URLs / sitemap / OG tags):
#   docker build \
#     --build-arg PDFSPROCKET_SITE_ORIGIN=https://your-domain.com \
#     --build-arg VITE_SITE_ORIGIN=https://your-domain.com \
#     -t pdfsprocket .
#
# Run:
#   docker run -d --name pdfsprocket -p 8080:8080 \
#     -e PDFSPROCKET_SITE_ORIGIN=https://your-domain.com \
#     -v pdfsprocket-data:/data \
#     pdfsprocket
#
# NOTE: html-to-pdf needs Puppeteer/Chromium, which is NOT installed here on
# purpose (it is heavy). That tool therefore stays disabled until you add
# "puppeteer" to apps/api dependencies and a Chromium runtime to this image.

# ---------------------------------------------------------------------------
# Base: runtime libraries for the optional tool binaries.
# ---------------------------------------------------------------------------
FROM node:22-bookworm-slim AS base
ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    PDFSPROCKET_WORKSPACE=/data/jobs
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ghostscript \
        qpdf \
        libreoffice-writer \
        libreoffice-calc \
        libreoffice-impress \
        ocrmypdf \
        tesseract-ocr \
        poppler-utils \
        fonts-dejavu \
        fonts-liberation \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# ---------------------------------------------------------------------------
# Build: install all deps and build core + api + prerendered web.
# Binaries are present here too, so the availability probe used during
# prerendering matches the runtime image.
# ---------------------------------------------------------------------------
FROM base AS build
ENV NODE_ENV=development
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci
COPY . .
ARG PDFSPROCKET_SITE_ORIGIN=https://pdfsprocket.com
ARG VITE_SITE_ORIGIN=https://pdfsprocket.com
ARG VITE_ADSENSE_PUBLISHER_ID=
ARG VITE_ADSENSE_SLOT_ID=
ARG VITE_GA_MEASUREMENT_ID=
ARG VITE_CONTACT_EMAIL=
ARG VITE_CONTACT_ADDRESS=
ENV PDFSPROCKET_SITE_ORIGIN=$PDFSPROCKET_SITE_ORIGIN \
    VITE_SITE_ORIGIN=$VITE_SITE_ORIGIN \
    VITE_ADSENSE_PUBLISHER_ID=$VITE_ADSENSE_PUBLISHER_ID \
    VITE_ADSENSE_SLOT_ID=$VITE_ADSENSE_SLOT_ID \
    VITE_GA_MEASUREMENT_ID=$VITE_GA_MEASUREMENT_ID \
    VITE_CONTACT_EMAIL=$VITE_CONTACT_EMAIL \
    VITE_CONTACT_ADDRESS=$VITE_CONTACT_ADDRESS
RUN npm run build

# ---------------------------------------------------------------------------
# Runtime: only built artifacts + node_modules + the apt libs from base.
# ---------------------------------------------------------------------------
FROM base AS runtime
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/packages/core/package.json ./packages/core/package.json
COPY --from=build /app/packages/core/dist ./packages/core/dist
COPY --from=build /app/apps/api/package.json ./apps/api/package.json
COPY --from=build /app/apps/api/dist ./apps/api/dist
COPY --from=build /app/apps/web/dist ./apps/web/dist
RUN mkdir -p /data/jobs
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "apps/api/dist/index.js"]
