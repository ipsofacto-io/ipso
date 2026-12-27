export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=no";

export function normalizedPath(path: string): string {
  return `/${path.split("/").filter(Boolean).join("/")}`;
}

// Use the published origin even for previews. Never copy the request host or query into citations.
export function docsUrl(path: string): string {
  const url = new URL("https://docs.ipsoplatform.io");
  url.pathname = normalizedPath(path.split(/[?#]/, 1)[0]);
  return url.href;
}

export const discoveryLinks = [
  { rel: "search", type: "text/markdown", href: docsUrl("/.well-known/search") },
  { rel: "sitemap", type: "application/xml", href: docsUrl("/sitemap.xml") },
  { rel: "describedby", type: "text/plain", href: docsUrl("/llms.txt") },
  { rel: "describedby", type: "text/plain", href: docsUrl("/llms-full.txt") },
];

export function pageLinks(path: string) {
  const href = docsUrl(path);
  return [
    { tagName: "link" as const, rel: "canonical", href },
    { tagName: "link" as const, rel: "alternate", type: "text/markdown", href },
  ];
}

export function socialMeta(path: string, title: string, description: string) {
  return [
    { property: "og:title", content: `${title} | ipso docs` },
    { property: "og:description", content: description },
    { property: "og:url", content: docsUrl(path) },
    { property: "og:image", content: docsUrl("/og-image.png") },
    { property: "og:image:alt", content: "Turn decisions into checks. ipso denies an edit that stores money as a float." },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

export function addDiscoveryHeaders(headers: Headers, pagePath?: string): void {
  headers.set("Content-Signal", CONTENT_SIGNAL);
  const links = pagePath ? [...pageLinks(pagePath), ...discoveryLinks] : discoveryLinks;
  for (const { href, rel, type } of links) {
    headers.append("Link", `<${href}>; rel="${rel}"${type ? `; type="${type}"` : ""}`);
  }
}
