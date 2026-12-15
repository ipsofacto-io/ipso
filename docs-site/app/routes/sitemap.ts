import { docsUrl } from "../discovery";
import contentIndex from "../generated/content-index.json";

export function loader() {
  const urls = contentIndex.pages.map(({ url }) => {
    const location = docsUrl(url).replaceAll("&", "&amp;").replaceAll("'", "&apos;");
    return `  <url><loc>${location}</loc></url>`;
  });
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
  ];
  return new Response(`${xml.join("\n")}\n`, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
}
