import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function browserSecurityPolicy(apiUrl) {
  const apiOrigin = new URL(apiUrl, "http://localhost:5051");
  const extraOrigin = /^https?:$/.test(apiOrigin.protocol) ? apiOrigin.origin : "";
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "script-src 'self' https://maps.googleapis.com https://maps.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    `img-src 'self' data: blob: https: ${extraOrigin}`,
    `connect-src 'self' ${extraOrigin} https://*.iconify.design https://*.iconify.net https://*.simplesvg.com https://*.unisvg.com https://maps.googleapis.com https://maps.gstatic.com https://live.icecat.biz`,
    "frame-src https://maps.google.com https://www.google.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
    "worker-src 'self' blob:"
  ].join("; ");

  return {
    name: "crm-content-security-policy",
    apply: "build",
    transformIndexHtml() {
      return [{
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: policy },
        injectTo: "head-prepend"
      }];
    }
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), browserSecurityPolicy(loadEnv(mode, process.cwd()).VITE_API_URL || "http://localhost:5051")],
  server: {
    port: 5174
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url))
    }
  }
}));
