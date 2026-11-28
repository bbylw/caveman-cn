import { defineConfig } from "vite-plus";

export default defineConfig({
  // Synced docs, their translations and the translated README keep their upstream formatting.
  fmt: {
    ignorePatterns: ["src/docs/content/**", "src/docs/content-zh/**", "README.md", "LICENSE"],
  },
  lint: {
    ignorePatterns: ["src/docs/content/**", "src/docs/content-zh/**", "dist/**"],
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
