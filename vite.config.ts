import * as path from "path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

import pkg from "./package.json";

export default defineConfig({
  plugins: [dts({ outDir: "dist/types" })],
  build: {
    lib: {
      entry: path.resolve(__dirname, "src/index.ts"),
      name: "GitDiffView",
      formats: ["es", "cjs"],
      fileName: (format) =>
        format === "cjs"
          ? `vanjs-git-diff-view.cjs`
          : format === "es"
            ? `vanjs-git-diff-view.mjs`
            : `vanjs-git-diff-view.js`,
    },
    sourcemap: true,
    minify: false,
    rollupOptions: {
      external: ["vanjs-core", "vanjs-ext", "@git-diff-view/core", "@git-diff-view/utils"],
    },
  },
  define: {
    __VERSION__: JSON.stringify(pkg.version),
    __DEV__: "false",
  },
});
