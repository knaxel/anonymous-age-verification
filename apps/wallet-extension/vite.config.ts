import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { fileURLToPath } from "url";
import { nodePolyfills } from "vite-plugin-node-polyfills";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: __dirname,
  plugins: [nodePolyfills(), react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  optimizeDeps: {
    include: ["@anonymous-age-verification/wallet-lib", "@anonymous-age-verification/crypto"],
  },
  server: {
    port: 5174,
    strictPort: true, // fail if 5174 is in use so demo (5173) and wallet (5174) stay fixed
  },
  build: {
    commonjsOptions: {
      include: [/wallet-lib/, /crypto/, /node_modules/],
      transformMixedEsModules: true,
    },
    outDir: "dist",
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, "index.html"),
        popup: path.resolve(__dirname, "popup.html"),
        wallet: path.resolve(__dirname, "wallet.html"),
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "[name].js",
        assetFileNames: "[name].[ext]",
      },
    },
  },
});
