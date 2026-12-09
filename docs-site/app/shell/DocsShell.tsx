import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { List, X } from "@phosphor-icons/react";
import type { Node, Root } from "fumadocs-core/page-tree";

import { Wordmark } from "../brand";
import { SearchDialog } from "./SearchDialog";
import { ThemeSwitcher } from "./ThemeSwitcher";

export interface TocItem {
  title: string;
  url: string;
  depth: number;
}

export interface Neighbour {
  name: string;
  url: string;
}

export interface DocsShellProps {
  title: string;
  description?: string;
  url: string;
  tree: Root;
  toc?: TocItem[];
  previous?: Neighbour;
  next?: Neighbour;
  children: ReactNode;
}

function collectUrls(nodes: Node[], into: Set<string>) {
  for (const node of nodes) {
    if (node.type === "separator") continue;
    if (node.type === "folder") {
      if (node.index?.url) into.add(node.index.url);
      collectUrls(node.children ?? [], into);
      continue;
    }
    into.add(node.url);
  }
}

export function crumbHrefs(url: string, pages: ReadonlySet<string>): { href: string; label: string; linked: boolean }[] {
  if (url === "/") return [];
  const crumbs = url.split("/").filter(Boolean);
  return crumbs.map((label, index) => {
    const href = `/${crumbs.slice(0, index + 1).join("/")}`;
    const last = index === crumbs.length - 1;
    return { href, label, linked: !last && pages.has(href) };
  });
}

function labelOf(name: ReactNode): string {
  if (typeof name === "string" || typeof name === "number") return String(name);
  return "Page";
}

function TreeNodes({ nodes, url }: { nodes: Node[]; url: string }) {
  return (
    <ul>
      {nodes.map((node, index) => {
        if (node.type === "separator") {
          return <li key={node.$id ?? `sep-${index}`}>{node.name ? labelOf(node.name) : null}</li>;
        }
        if (node.type === "folder") {
          return (
            <li key={node.$id ?? node.$ref?.folder ?? `folder-${index}`}>
              <details open>
                <summary>{labelOf(node.name)}</summary>
                {node.index ? (
                  <ul>
                    <li>
                      <Link to={node.index.url} aria-current={node.index.url === url ? "page" : undefined}>
                        {labelOf(node.index.name)}
                      </Link>
                    </li>
                  </ul>
                ) : null}
                <TreeNodes nodes={node.children} url={url} />
              </details>
            </li>
          );
        }
        return (
          <li key={node.$id ?? node.url}>
            <Link to={node.url} aria-current={node.url === url ? "page" : undefined}>
              {labelOf(node.name)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DocsShell({ title, description, url, tree, toc = [], previous, next, children }: DocsShellProps) {
  const navBox = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (navBox.current) navBox.current.checked = false;
  }, [url]);
  const pages = new Set<string>();
  collectUrls(tree.children, pages);
  const crumbs = crumbHrefs(url, pages);

  return (
    <div className="docs-shell">
      <input ref={navBox} id="docs-nav" className="docs-nav-check" type="checkbox" />
      <a className="docs-skip" href="#docs-content">
        Skip to content
      </a>
      <header className="docs-topbar">
        <label htmlFor="docs-nav" className="docs-nav-toggle">
          <List className="docs-nav-closed" size={18} aria-hidden="true" />
          <X className="docs-nav-open" size={18} aria-hidden="true" />
          Menu
        </label>
        <Link to="/" className="docs-brand" aria-label="ipso docs">
          <Wordmark height={28} />
        </Link>
        <SearchDialog />
        <ThemeSwitcher />
      </header>
      <div className="docs-frame">
        <nav className="docs-sidebar" aria-label="Sections">
          <TreeNodes nodes={tree.children} url={url} />
        </nav>
        <article className="docs-main" id="docs-content">
          {crumbs.length > 0 ? (
            <nav className="docs-crumbs" aria-label="Breadcrumb">
              <ol>
                <li>
                  <Link to="/">Docs</Link>
                </li>
                {crumbs.map((crumb) => (
                  <li key={crumb.href}>
                    {crumb.linked ? <Link to={crumb.href}>{crumb.label}</Link> : <span aria-current={crumb.href === url ? "page" : undefined}>{crumb.label}</span>}
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <header className="docs-title">
            <h1>{title}</h1>
            {description ? <p>{description}</p> : null}
          </header>
          <div className="docs-prose">{children}</div>
          <nav className="docs-pager" aria-label="Pages">
            {previous ? (
              <Link to={previous.url} rel="prev">
                <span className="docs-pager-kicker">Previous</span>
                <span>{previous.name}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link to={next.url} rel="next">
                <span className="docs-pager-kicker">Next</span>
                <span>{next.name}</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        </article>
        <aside className="docs-toc" aria-label="On this page">
          <p className="docs-toc-label">On this page</p>
          {toc.length > 0 ? (
            <ol>
              {toc.map((item) => (
                <li key={item.url} data-depth={item.depth}>
                  <a href={item.url}>{item.title}</a>
                </li>
              ))}
            </ol>
          ) : (
            <p>No headings on this page.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
