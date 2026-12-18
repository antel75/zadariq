import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { mcpPlugin } from "@lovable.dev/mcp-js/stacks/supabase/vite";
import { storyCards } from "./scripts/story-cards";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    // Keep editorial drafts and daily snapshots out of the local web server.
    fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.otkrica/**"] },
    watch: { ignored: ["**/.otkrica/**"] },
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger(), mcpPlugin(), storyCards()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
