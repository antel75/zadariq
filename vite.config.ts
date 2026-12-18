import { buildSitemap } from "./scripts/generate-sitemap";
import { defineConfig, type Plugin, type ProxyOptions, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";
import { storyCards } from "./scripts/story-cards";

// Only the three fixed public XML paths listed in vercel.json.
function dhmz(url: string): ProxyOptions {
  const { origin, pathname } = new URL(url);
  return {
    target: origin,
    changeOrigin: true,
    rewrite: () => pathname,
    configure(proxy) {
      proxy.on("proxyReq", request => {
        request.removeHeader("cookie");
        request.removeHeader("authorization");
        request.removeHeader("referer");
      });
    },
  };
}

// Use the very same handler in Vite as in production. Resolve it at request time
// so builds never contact a retailer or carrier, or bundle server code in the SPA.
function publicApi(name: 'sunday' | 'sailings'): Plugin {
  const route = '/api/' + name;
  const handler = new URL('.' + route + '.mjs', import.meta.url).href;
  const install = (server: Pick<ViteDevServer, "middlewares"> & Partial<Pick<ViteDevServer, "ssrLoadModule">>) => {
    server.middlewares.use((req, res, next) => {
      if (req.url?.split("?")[0] !== route) return next();
      const code = server.ssrLoadModule ? server.ssrLoadModule(route + '.mjs') : import(handler);
      code.then(({ default: serve }) => serve(req, res)).catch(next);
    });
  };
  return { name: name + '-api', configureServer: install, configurePreviewServer: install };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    // Keep editorial drafts and daily snapshots out of the local web server.
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.otkrica/**"] },
    watch: { ignored: ["**/.otkrica/**"] },
    proxy: {
      "^/dhmz/danas\\.xml$": dhmz("https://meteo.hr/upozorenja/cap_hr_today.xml"),
      "^/dhmz/sutra\\.xml$": dhmz("https://meteo.hr/upozorenja/cap_hr_tomorrow.xml"),
      "^/dhmz/more\\.xml$": dhmz("https://vrijeme.hr/more_n.xml"),
    },
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), { name: 'ziq-sitemap', apply: 'build' as const, buildStart: buildSitemap }, publicApi('sunday'), publicApi('sailings'), mode === "development" && componentTagger(), mcpPlugin(), storyCards()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
