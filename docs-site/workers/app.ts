import { createContext, createRequestHandler, RouterContextProvider, type ServerBuild } from "react-router";

import { addDiscoveryHeaders } from "../app/discovery";
import contentIndex from "../app/generated/content-index.json";
import { httpsRedirectUrl } from "../app/https-redirect";
import { markdownResponse, requestedPage } from "../app/markdown-response";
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
    const page = requestedPage(contentIndex.pages, request);
    const loadContext = new RouterContextProvider();
    loadContext.set(cloudflareContext, { env, ctx });
    loadContext.set(scriptNonceContext, nonce);
    const response = markdownResponse(page, request) ?? (await requestHandler(request, loadContext));
    const secured = applySecurityHeaders(response, nonce, security);
    addDiscoveryHeaders(secured.headers, response.ok ? page?.url : undefined);
    return secured;
  },
};
