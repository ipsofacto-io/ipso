import { createContext, createRequestHandler, RouterContextProvider, type ServerBuild } from "react-router";

import contentIndex from "../app/generated/content-index.json";
import { httpsRedirectUrl } from "../app/https-redirect";
import { markdownResponse } from "../app/markdown-response";
import { scriptNonceContext } from "../app/request-context";
import { applySecurityHeaders } from "../app/security";

interface WorkerEnv {
  [key: string]: unknown;
}

interface WorkerContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const cloudflareContext = createContext<{ env: WorkerEnv; ctx: WorkerContext } | null>(null);

const requestHandler = createRequestHandler(() => import("virtual:react-router/server-build") as unknown as Promise<ServerBuild>);

function scriptNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: WorkerContext) {
    const https = httpsRedirectUrl(request.url);
    if (https) return Response.redirect(https, 301);
    const nonce = scriptNonce();
    const security = { development: import.meta.env.DEV === true };
    const markdown = markdownResponse(contentIndex.pages, request);
    if (markdown) return applySecurityHeaders(markdown, nonce, security);
    const loadContext = new RouterContextProvider();
    loadContext.set(cloudflareContext, { env, ctx });
    loadContext.set(scriptNonceContext, nonce);
    const response = await requestHandler(request, loadContext);
    return applySecurityHeaders(response, nonce, security);
  },
};
