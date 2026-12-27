import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/**
 * Never place the no-write demo in the application's shared manual chunks:
 * those chunks can evaluate unrelated auth/SDK feature probes on import.
 * Require one closed executable and reject auth, telemetry and DB modules.
 */
function demoIsolationGuard(): Plugin {
  return {
    name: "moment-demo-isolation",
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter(output => output.type === "chunk");
      if (chunks.length !== 1) this.error("The Moment demo must have exactly one JavaScript bundle.");
      const [chunk] = chunks;
      if (!chunk.isEntry || chunk.imports.length || chunk.dynamicImports.length) {
        this.error("The Moment demo must not load any other JavaScript chunk or runtime import.");
      }
      const forbidden = Object.keys(chunk.modules).filter(id =>
        /supabase|authcontext|growthtracker|metapixel|marketing-attribution/i.test(id),
      );
      if (forbidden.length || chunk.code.includes("lswt-")) {
        this.error("A database, authentication, telemetry or SDK storage probe entered the isolated Moment demo.");
      }
      this.info(`Isolated Moment demo: ${Object.keys(chunk.modules).length} bundled modules; zero runtime imports or forbidden SDK modules.`);
    },
  };
}

// Run after the normal web build. Do not delete, copy over, or reconfigure
// the app output. Give the standalone assets a separate filename namespace.
export default defineConfig({
  root: __dirname,
  publicDir: false,
  plugins: [react(), demoIsolationGuard()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
    dedupe: ["react", "react-dom"],
  },
  build: {
    outDir: "dist",
    emptyOutDir: false,
    modulePreload: false,
    rollupOptions: {
      input: path.resolve(__dirname, "moment-demo.html"),
      output: {
        inlineDynamicImports: true,
        entryFileNames: "assets/moment-demo-[hash].js",
        assetFileNames: "assets/moment-demo-[name]-[hash][extname]",
      },
    },
  },
});
