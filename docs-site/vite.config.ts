import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { fumadocsMdx } from "fumadocs-mdx/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    fumadocsMdx(),
    reactRouter(),
  ],
  // Bundle the docs compiler into the Worker. Vite names this ssr.noExternal.
  ssr: {
    noExternal: ["fumadocs-core", "fumadocs-mdx"],
  },
});
