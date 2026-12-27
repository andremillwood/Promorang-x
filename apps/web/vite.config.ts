import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");
  const supabaseUrl = env.VITE_SUPABASE_URL ?? env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const supabaseKey =
    env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    env.VITE_SUPABASE_ANON_KEY ??
    env.SUPABASE_ANON_KEY ??
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    process.env.VITE_SUPABASE_ANON_KEY ??
    process.env.SUPABASE_ANON_KEY;

  return {
  define: {
    "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(supabaseUrl),
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify(supabaseKey),
    "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(env.VITE_SUPABASE_ANON_KEY ?? supabaseKey),
  },
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@/components/radar/MomentDetailModal": path.resolve(__dirname, "./src/components/radar/production-safe/MomentDetailModal.tsx"),
      "@/lib/curated-radar": path.resolve(__dirname, "./src/lib/production-safe/curated-radar.ts"),
      "@/data/demo-moments": path.resolve(__dirname, "./src/data/production-safe/demo-moments.ts"),
      "@/data/culture-demo": path.resolve(__dirname, "./src/data/production-safe/culture-demo.ts"),
      "@/data/discoveriesData": path.resolve(__dirname, "./src/data/production-safe/discoveriesData.ts"),
      "@": path.resolve(__dirname, "./src"),
      "@promorang/shared": path.resolve(__dirname, "../../packages/shared/src/index.ts"),
    },
    // npm workspaces may hoist React to the repository root. Dedupe keeps
    // a single React instance without hard-coding a physical node_modules path,
    // which also preserves React subpath exports such as react/jsx-dev-runtime.
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    exclude: ["lovable-tagger"],
    include: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        app: path.resolve(__dirname, "index.html"),
        designLab: path.resolve(__dirname, "design-lab.html"),
        participantNext: path.resolve(__dirname, "participant-next.html"),
        momentDemo: path.resolve(__dirname, "moment-demo.html"),
      },
      output: {
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-radix": [
            "@radix-ui/react-dialog",
            "@radix-ui/react-dropdown-menu",
            "@radix-ui/react-popover",
            "@radix-ui/react-select",
            "@radix-ui/react-tabs",
            "@radix-ui/react-tooltip",
          ],
          "vendor-framer": ["framer-motion"],
          "vendor-query": ["@tanstack/react-query"],
          "vendor-supabase": ["@supabase/supabase-js"],
          "vendor-icons": ["lucide-react"],
        },
      },
    },
  },
  };
});