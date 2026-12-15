import { docsUrl } from "../discovery";
import contentIndex from "../generated/content-index.json";

function escapeXmlText(value: string): string {
  let out = "";
  for (const ch of value) {
    if (ch === "&") out += "&amp;";
    else if (ch === "'") out += "&apos;";
    else if (ch === '"') out += "&quot;";
    else if (ch === "<") out += "&lt;";
    else if (ch === ">") out += "&gt;";
    else out += ch;
  }
  return out;
}

export function loader() {
  const urls = contentIndex.pages.map(({ url }) => {
    const location = escapeXmlText(docsUrl(url));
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
