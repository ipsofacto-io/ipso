import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MagnifyingGlass } from "@phosphor-icons/react";

import type { SearchHit } from "../search";

export function SearchDialog() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const input = useRef<HTMLInputElement>(null);
  const titleId = useId();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    input.current?.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open || term.trim().length < 2) {
      setHits([]);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    setHits([]);
    const controller = new AbortController();
    const handle = window.setTimeout(() => {
      void fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error("search");
          return response.json() as Promise<{ results?: SearchHit[] }>;
        })
        .then((body) => {
          if (controller.signal.aborted) return;
          setHits(body.results ?? []);
          setStatus("done");
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setHits([]);
          setStatus("error");
        });
    }, 120);
    return () => {
      controller.abort();
      window.clearTimeout(handle);
    };
  }, [open, term]);

  return (
    <>
      <button type="button" className="docs-search-open" onClick={() => setOpen(true)}>
        <MagnifyingGlass size={16} aria-hidden="true" />
        <span>Search</span>
        <kbd>Cmd K</kbd>
      </button>
      {open
        ? createPortal(
        <div className="docs-search-backdrop" onClick={() => setOpen(false)}>
          <div
            className="docs-search"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={(event) => {
              if (event.key !== "Tab") return;
              const first = input.current;
              const last = event.currentTarget.querySelector<HTMLButtonElement>(".docs-search-close");
              if (event.shiftKey ? event.target === first : event.target === last) {
                event.preventDefault();
                (event.shiftKey ? last : first)?.focus();
              }
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id={titleId} className="docs-sr">
              Search the docs
            </h2>
            <label className="docs-search-field">
              <MagnifyingGlass size={18} aria-hidden="true" />
              <span className="docs-sr">Query</span>
              <input ref={input} value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search the docs" />
            </label>
            <ul>
              {hits.map((hit) => (
                <li key={hit.url}>
                  <a href={hit.url} onClick={() => setOpen(false)}>
                    {hit.title}
                  </a>
                  {hit.description ? <span>{hit.description}</span> : null}
                </li>
              ))}
            </ul>
            {status === "done" && hits.length === 0 ? <p role="status">No matches. Try a shorter query.</p> : null}
            {status === "error" ? <p role="alert">Search is unavailable. Try again or browse the sidebar.</p> : null}
            <button type="button" className="docs-search-close" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  );
}
