import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  route("api/search", "routes/search.ts"),
  route(".well-known/search", "routes/agent-search.ts"),
  route("robots.txt", "routes/robots.ts"),
  route("sitemap.xml", "routes/sitemap.ts"),
  route("llms.txt", "routes/llms.ts"),
  route("llms-full.txt", "routes/llms-full.ts"),
  route("reference/api", "routes/api-index.tsx"),
  route("reference/api/:operationId", "routes/api-operation.tsx"),
  index("routes/page.tsx"),
  route("*", "routes/splat.tsx"),
] satisfies RouteConfig;
