import { defineConfig } from "fumadocs-mdx/config";

// The default highlighter writes inline style attributes. style-src 'self' would drop them,
// so headings and slugs stay and the highlighter does not.
export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: false,
    // Synced markdown must not import local paths or probe remote URLs at build time.
    remarkImageOptions: false,
  },
});
