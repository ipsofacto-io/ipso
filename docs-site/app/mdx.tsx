import type { AnchorHTMLAttributes, ReactNode, TableHTMLAttributes } from "react";
import { Link } from "react-router";

import { DocsPre } from "./blocks/code-block";

import { BitemporalScrubber } from "./components/interactive/BitemporalScrubber";
import { EdrGateSimulator } from "./components/interactive/EdrGateSimulator";
import { QuickstartTerminal } from "./components/interactive/QuickstartTerminal";
import { RiveScene } from "./components/interactive/RiveScene";
import { ScopeWaiverExplorer } from "./components/interactive/ScopeWaiverExplorer";
import { HookScene, PipelineScene, ScopeScene, TerminalScene, TimelineScene } from "./components/interactive/scenes";

function safeHref(href: string | undefined): "site" | "external" | "hash" | null {
  if (!href) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return "site";
  if (href.startsWith("https://") || href.startsWith("http://") || href.startsWith("mailto:")) return "external";
  if (href.startsWith("#")) return "hash";
  return null;
}

function isAsset(href: string): boolean {
  const path = href.split(/[?#]/)[0] ?? href;
  return /\.(json|ya?ml|svg|png|ico|webp|txt|xml|webmanifest)$/i.test(path);
}

function DocsAnchor({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const kind = safeHref(href);
  if (kind === "site" && href && !isAsset(href)) return <Link to={href}>{children}</Link>;
  if (kind === "site" && href) return <a href={href}>{children}</a>;
  if (kind === "external" || kind === "hash") {
    return (
      <a href={href} {...rest} {...(kind === "external" && href?.startsWith("http") ? { rel: "noreferrer", target: "_blank" } : {})}>
        {children}
      </a>
    );
  }
  return <span>{children}</span>;
}

function DocsTable(props: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="docs-table">
      <table {...props} />
    </div>
  );
}

export const mdxComponents = {
  a: DocsAnchor,
  pre: DocsPre,
  table: DocsTable,
  QuickstartTerminal,
  EdrGateSimulator,
  BitemporalScrubber,
  ScopeWaiverExplorer,
  RiveScene,
  PipelineScene,
  TimelineScene,
  ScopeScene,
  HookScene,
  TerminalScene,
};

export function MdxContent({ Content }: { Content: (props: { components: typeof mdxComponents }) => ReactNode }) {
  return <Content components={mdxComponents} />;
}
