import { CONTENT_SIGNAL, docsUrl } from "../discovery";

export function loader() {
  const rules = [
    "User-agent: *",
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "Allow: /",
    "",
    "User-agent: GPTBot",
    "Disallow: /",
    "",
    "User-agent: ClaudeBot",
    "Disallow: /",
    "",
    `Sitemap: ${docsUrl("/sitemap.xml")}`,
  ];
  return new Response(`${rules.join("\n")}\n`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
