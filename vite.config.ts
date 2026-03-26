import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// When deploying to GitHub Pages the site lives at /<repo-name>/.
// The workflow passes REPO_NAME so asset paths resolve correctly.
const base =
  process.env.GITHUB_PAGES === "true" ? `/${process.env.REPO_NAME}/` : "/";

export default defineConfig({
  base,
  plugins: [react()],
});
