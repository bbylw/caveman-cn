import { defineConfig } from "vite-plus";

export default defineConfig({
  // Synced docs and the translated README keep their upstream formatting.
  fmt: {
    ignorePatterns: ["src/docs/content/**", "README.md", "LICENSE"],
  },
  lint: {
    ignorePatterns: ["src/docs/content/**", "dist/**"],
  },
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        docs: "docs.html",
      },
    },
  },
});
