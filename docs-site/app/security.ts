const POLICY =
  "default-src 'none'; script-src 'self' 'wasm-unsafe-eval' 'nonce-NONCE'; style-src STYLE; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

export interface SecurityPolicyOptions {
  /** Vite injects CSS as inline style tags in `react-router dev`; production keeps linked stylesheets only. */
  development?: boolean;
}

export function contentSecurityPolicy(nonce: string, options: SecurityPolicyOptions = {}): string {
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(nonce) || nonce.length < 16) throw new Error("script nonce");
  const styleSrc = options.development ? "style-src 'self' 'unsafe-inline'" : "style-src 'self'";
  return POLICY.replace("NONCE", nonce).replace("style-src STYLE", styleSrc);
}

export function applySecurityHeaders(response: Response, nonce: string, options: SecurityPolicyOptions = {}): Response {
  const headers = new Headers(response.headers);
  headers.set("Content-Security-Policy", contentSecurityPolicy(nonce, options));
  headers.set("Strict-Transport-Security", "max-age=31536000");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  // Constant DENY; CSP frame-ancestors 'none' is the primary control.
  // nosemgrep: javascript.express.security.x-frame-options-misconfiguration.x-frame-options-misconfiguration
  headers.set("X-Frame-Options", "DENY");
  headers.set("Cross-Origin-Opener-Policy", "same-origin");
  const vary = headers.get("Vary");
  headers.set("Vary", vary ? `${vary}, Accept` : "Accept");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
