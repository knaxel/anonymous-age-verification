import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  optimizeDeps: {
    include: ["@anonymous-age-verification/wallet-lib", "@anonymous-age-verification/crypto"],
  },
  build: {
    commonjsOptions: {
      include: [/wallet-lib/, /crypto/, /node_modules/],
      transformMixedEsModules: true,
    },
    outDir: "dist",
    rollupOptions: {
      input: {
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
