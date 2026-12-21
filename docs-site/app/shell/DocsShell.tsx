import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { CaretRight, List, X } from "@phosphor-icons/react";
import type { Folder, Node, Root } from "fumadocs-core/page-tree";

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
  crumbs?: Crumb[];
  previous?: Neighbour;
  next?: Neighbour;
  children: ReactNode;
}

export interface Crumb {
  label: string;
  href?: string;
}

function labelOf(name: ReactNode): string {
  if (typeof name === "string" || typeof name === "number") return String(name);
  return "Page";
}

function findTrail(nodes: Node[], url: string, parents: Crumb[]): { trail: Crumb[]; name: string } | undefined {
  for (const node of nodes) {
    if (node.type === "separator") continue;
    if (node.type === "page") {
      if (node.url === url) return { trail: parents, name: labelOf(node.name) };
      continue;
    }
    if (node.index?.url === url) return { trail: parents, name: labelOf(node.name) };
    const hit = findTrail(node.children, url, [...parents, { label: labelOf(node.name), href: node.index?.url }]);
    if (hit) return hit;
  }
  return undefined;
}

function nearestInTree(tree: Root, url: string): { at: string; trail: Crumb[]; name: string } | undefined {
  for (let at = url; at !== ""; at = at.slice(0, at.lastIndexOf("/"))) {
    const hit = findTrail(tree.children, at, []);
    if (hit) return { at, ...hit };
  }
  return undefined;
}

export function crumbTrail(tree: Root, url: string): Crumb[] {
  if (url === "/") return [];
  const hit = nearestInTree(tree, url);
  if (!hit) return [];
  return hit.at === url ? hit.trail : [...hit.trail, { label: hit.name, href: hit.at }];
}

export function containsUrl(folder: Folder, url: string): boolean {
  if (folder.index?.url === url) return true;
  return folder.children.some((child) => (child.type === "folder" ? containsUrl(child, url) : child.type === "page" && child.url === url));
}

interface Current {
  url: string;
  exact: boolean;
}

function PageLink({ to, current, label }: { to: string; current: Current; label: string }) {
  const here = to === current.url ? (current.exact ? "page" : "true") : undefined;
  return (
    <Link to={to} aria-current={here}>
      {label}
    </Link>
  );
}

function TreeNodes({ nodes, current, depth }: { nodes: Node[]; current: Current; depth: number }) {
  return nodes.map((node, index) => {
    if (node.type === "separator") {
      return <li key={node.$id ?? `sep-${index}`}>{node.name ? labelOf(node.name) : null}</li>;
    }
    if (node.type === "folder") {
      const active = containsUrl(node, current.url);
      return (
        <li key={node.$id ?? node.$ref?.folder ?? `folder-${index}`} className={depth === 0 ? "docs-tree-section" : "docs-tree-folder"}>
          <details open={active || node.defaultOpen === true}>
            <summary data-active={active ? "" : undefined}>
              <CaretRight className="docs-tree-caret" size={12} weight="bold" aria-hidden="true" />
              <span>{labelOf(node.name)}</span>
            </summary>
            <ul className={depth === 0 ? "docs-tree-items" : "docs-tree-items docs-tree-nested"}>
              {node.index ? (
                <li>
                  <PageLink to={node.index.url} current={current} label="Overview" />
                </li>
              ) : null}
              <TreeNodes nodes={node.children} current={current} depth={depth + 1} />
            </ul>
          </details>
        </li>
      );
    }
    return (
      <li key={node.$id ?? node.url}>
        <PageLink to={node.url} current={current} label={node.url === "/" ? "Overview" : labelOf(node.name)} />
      </li>
    );
  });
}

export function DocsShell({ title, description, url, tree, toc = [], crumbs: trail = [], previous, next, children }: DocsShellProps) {
  const navBox = useRef<HTMLInputElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const revealCurrent = () => {
    const nav = sidebar.current;
    if (!nav) return;
    for (const summary of nav.querySelectorAll("summary[data-active]")) {
      if (summary.parentElement instanceof HTMLDetailsElement) summary.parentElement.open = true;
    }
    const link = nav.querySelector<HTMLElement>("a[aria-current]");
    if (!link) return;
    const top = link.offsetTop;
    if (top < nav.scrollTop || top + link.offsetHeight > nav.scrollTop + nav.clientHeight) {
      nav.scrollTop = top - nav.clientHeight / 3;
    }
  };
  useEffect(() => {
    if (navBox.current) navBox.current.checked = false;
    revealCurrent();
  }, [url]);
  const nearest = url === "/" ? undefined : nearestInTree(tree, url);
  const current: Current = { url: nearest?.at ?? url, exact: !nearest || nearest.at === url };
  const crumbs = [...crumbTrail(tree, url), ...trail];

  return (
    <div className="docs-shell">
      <input ref={navBox} id="docs-nav" className="docs-nav-check" type="checkbox" onChange={(event) => event.currentTarget.checked && revealCurrent()} />
      <a className="docs-skip" href="#docs-content">
        Skip to content
      </a>
      <header className="docs-topbar">
        <div className="docs-topbar-inner">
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
        </div>
      </header>
      <div className="docs-frame">
        <nav ref={sidebar} className="docs-sidebar" aria-label="Sections">
          <ul className="docs-tree">
            <TreeNodes nodes={tree.children} current={current} depth={0} />
          </ul>
        </nav>
        <article className="docs-main" id="docs-content">
          {url !== "/" ? (
            <nav className="docs-crumbs" aria-label="Breadcrumb">
              <ol>
                <li>
                  <Link to="/">Docs</Link>
                </li>
                {crumbs.map((crumb, index) => (
                  <li key={`${index}-${crumb.label}`}>{crumb.href ? <Link to={crumb.href}>{crumb.label}</Link> : <span>{crumb.label}</span>}</li>
                ))}
                <li>
                  <span aria-current="page">{title}</span>
                </li>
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
