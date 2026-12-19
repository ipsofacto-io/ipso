import { useEffect, type ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse } from "react-router";

import { discoveryLinks } from "./discovery";
import { applyThemePreference, readThemePreference } from "./theme";
import "./fonts";
import "./brand/styles/tokens.css";
import "./brand/styles/base.css";
import "./brand/styles/ipso.css";
import "./styles/docs.css";
import "./styles/scenes.css";

export const links = () => [
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  { rel: "manifest", href: "/site.webmanifest" },
  ...discoveryLinks,
];

export function meta() {
  return [
    { title: "ipso docs" },
    { name: "description", content: "Connect engineering decisions to checks that run locally and in CI." },
    { property: "og:title", content: "ipso docs" },
    { property: "og:image", content: "/og-image.png" },
    { name: "theme-color", content: "#fbf2f3" },
  ];
}

function ThemeSync() {
  useEffect(() => {
    applyThemePreference(readThemePreference());
  }, []);
  return null;
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body>
        <ThemeSync />
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main className="docs-missing">
      <h1>{missing ? "Page not found" : "Something went wrong"}</h1>
      <p>{missing ? "That page is not in these docs." : "The page could not be rendered."}</p>
      <a href="/">Back to the docs</a>
    </main>
  );
}
