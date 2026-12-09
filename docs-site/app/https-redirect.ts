export function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1";
}

/** Cleartext requests to a public host redirect to HTTPS. Loopback stays on HTTP for local smoke. */
export function httpsRedirectUrl(requestUrl: string): string | null {
  const url = new URL(requestUrl);
  if (url.protocol !== "http:" || isLoopbackHost(url.hostname)) return null;
  url.protocol = "https:";
  return url.toString();
}
