FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production

COPY scripts/serve.mjs scripts/support-server.mjs scripts/support-admin.mjs ./scripts/
COPY support-admin.html ./
COPY css/fonts.css css/base.css css/support.css css/support-admin.css ./css/
COPY js/support-admin.js js/support-labels.js js/support-messages.js js/ui.js js/interface-language.js js/interface-messages.js js/localized-content.js ./js/
COPY assets/fonts/ ./assets/fonts/
COPY assets/branding/mark.svg assets/branding/mark-paper.svg ./assets/branding/

EXPOSE 8080
CMD ["node", "scripts/serve.mjs", "--public-support"]
