import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const ADSENSE_CLIENT_PATTERN = /^ca-pub-\d{10,20}$/;

function adsenseHtmlPlugin(rawClientId: string | undefined): Plugin {
  const clientId = rawClientId?.trim() ?? '';
  const enabled = ADSENSE_CLIENT_PATTERN.test(clientId);

  return {
    name: 'csq-adsense-html',
    transformIndexHtml(html) {
      if (!enabled) return html;
      const scriptTag = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${clientId}" crossorigin="anonymous"></script>`;
      return html.replace('</head>', `    ${scriptTag}\n  </head>`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const adsenseClientId =
    process.env.VITE_ADSENSE_CLIENT_ID ?? env.VITE_ADSENSE_CLIENT_ID;

  return {
    plugins: [react(), tailwindcss(), adsenseHtmlPlugin(adsenseClientId)],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
                priority: 20,
              },
              {
                name: 'data-spots',
                test: /src[\\/]data[\\/](spots|enrichedSpots|elevation\.json|essentials\.json|wikiImages\.json|holidays\.json)/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
  };
});
