import { Copy, Check } from "@phosphor-icons/react";
import { isValidElement, useEffect, useState, type ReactNode } from "react";

type Kind = "plain" | "comment" | "string" | "keyword" | "number" | "prompt";

interface Piece {
  kind: Kind;
  text: string;
}

const SHELL = new Set(["sh", "bash", "shell", "zsh", "console"]);

function isShell(lang: string): boolean {
  return SHELL.has(lang);
}
const DATA = new Set(["json", "yaml", "yml"]);
const CONFIG = new Set(["hcl", "tf", "terraform", "toml"]);

const SHELL_WORDS = new Set(["if", "then", "else", "elif", "fi", "for", "while", "do", "done", "case", "esac", "in", "function", "return", "export", "local"]);

function languageOf(className: string | undefined): string {
  return /language-([A-Za-z0-9_+-]+)/.exec(className ?? "")?.[1]?.toLowerCase() ?? "text";
}

function labelOf(lang: string): string {
  if (SHELL.has(lang)) return "Shell";
  if (lang === "json") return "JSON";
  if (lang === "yaml" || lang === "yml") return "YAML";
  if (CONFIG.has(lang)) return "HCL";
  if (lang === "text" || lang === "txt" || lang === "plaintext") return "Text";
  return lang.toUpperCase();
}

function pushWord(out: Piece[], word: string, keyword: boolean) {
  if (!word) return;
  if (/^-?\d+(\.\d+)?$/.test(word)) out.push({ kind: "number", text: word });
  else if (keyword && SHELL_WORDS.has(word)) out.push({ kind: "keyword", text: word });
  else out.push({ kind: "plain", text: word });
}

function scanQuoted(line: string, start: number, quote: string): number {
  let index = start + 1;
  while (index < line.length) {
    if (line[index] === "\\" && quote === '"') {
      index += 2;
      continue;
    }
    if (line[index] === quote) return index;
    index += 1;
  }
  return line.length - 1;
}

function highlightLine(line: string, lang: string): Piece[] {
  const out: Piece[] = [];
  let index = 0;
  let wordStart = true;
  if (SHELL.has(lang) && line.startsWith("$ ")) {
    out.push({ kind: "prompt", text: "$ " });
    index = 2;
  }
  while (index < line.length) {
    const char = line[index] ?? "";
    if ((SHELL.has(lang) || CONFIG.has(lang) || lang === "yaml" || lang === "yml") && char === "#") {
      out.push({ kind: "comment", text: line.slice(index) });
      break;
    }
    if (char === '"' || char === "'") {
      const end = scanQuoted(line, index, char);
      out.push({ kind: "string", text: line.slice(index, end + 1) });
      index = end + 1;
      wordStart = false;
      continue;
    }
    if (DATA.has(lang) && /[\d-]/.test(char)) {
      const match = /^-?\d+(?:\.\d+)?/.exec(line.slice(index));
      if (match) {
        out.push({ kind: "number", text: match[0] });
        index += match[0].length;
        wordStart = false;
        continue;
      }
    }
    if (SHELL.has(lang) && /[A-Za-z_]/.test(char)) {
      const match = /^[A-Za-z_][A-Za-z0-9_-]*/.exec(line.slice(index));
      const word = match?.[0] ?? char;
      pushWord(out, word, wordStart);
      index += word.length;
      wordStart = false;
      continue;
    }
    out.push({ kind: "plain", text: char });
    wordStart = /\s/.test(char);
    index += 1;
  }
  if (lang === "json") return markJsonKeys(out);
  if (lang === "yaml" || lang === "yml") return markYamlKeys(out);
  return out;
}

function markJsonKeys(pieces: Piece[]): Piece[] {
  const next: Piece[] = [];
  for (let index = 0; index < pieces.length; index += 1) {
    const piece = pieces[index];
    if (!piece) continue;
    const after = pieces.slice(index + 1).find((item) => item.text.trim().length > 0);
    if (piece.kind === "string" && after?.text.trim().startsWith(":")) next.push({ kind: "keyword", text: piece.text });
    else next.push(piece);
  }
  return next;
}

function markYamlKeys(pieces: Piece[]): Piece[] {
  const text = pieces.map((piece) => piece.text).join("");
  const key = /^(\s*)([A-Za-z0-9_.-]+)(:)/.exec(text);
  if (!key) return pieces;
  const lead = key[1] ?? "";
  const name = key[2] ?? "";
  const rest = text.slice(lead.length + name.length + 1);
  const marked: Piece[] = [];
  if (lead) marked.push({ kind: "plain", text: lead });
  marked.push({ kind: "keyword", text: name });
  marked.push({ kind: "plain", text: `:${rest}` });
  return marked;
}

function textOf(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function DocsCode({ source, lang = "text" }: { source: string; lang?: string }) {
  const [result, setResult] = useState<"idle" | "copied" | "failed">("idle");
  const copied = result === "copied";
  useEffect(() => {
    setResult("idle");
  }, [source]);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setResult("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const lines = source.replace(/\n$/, "").split("\n");
  const label = labelOf(lang);
  const shell = isShell(lang);
  const promptFirst = shell && lines.length === 1 && !/^\s*(\$|#)/.test(lines[0] ?? "");
  const copyButton = (
    <button
      type="button"
      className="docs-code-copy"
      aria-label={copied ? "Copied" : `Copy ${label}`}
      onClick={() => {
        void copyText(source.replace(/\n$/, "")).then((ok) => setResult(ok ? "copied" : "failed"));
      }}
    >
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
    </button>
  );

  return (
    <figure className={shell ? "docs-code docs-term" : label === "Text" ? "docs-code docs-code-output" : "docs-code"}>
      <figcaption className="docs-code-bar">
        <span className="docs-term-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="docs-code-title">{label}</span>
        {copyButton}
      </figcaption>
      <span role="status" className={result === "failed" ? "docs-copy-error" : "docs-sr"}>
        {copied ? "Copied" : result === "failed" ? "Could not copy. Select the code and copy it manually." : ""}
      </span>
      <pre tabIndex={0} aria-label={`${label} snippet`}>
        <code>
          {lines.map((line, index) => (
            <span className="docs-code-line" key={`${index}-${line}`}>
              {promptFirst && index === 0 ? <span className="docs-term-prompt">$ </span> : null}
              {line.length === 0
                ? null
                : highlightLine(line, lang).map((piece, pieceIndex) =>
                    piece.kind === "plain" ? (
                      <span key={pieceIndex}>{piece.text}</span>
                    ) : (
                      <span key={pieceIndex} className={`docs-tok-${piece.kind}`}>
                        {piece.text}
                      </span>
                    ),
                  )}
              {shell && lines.length === 1 && index === 0 ? <span className="docs-term-caret" aria-hidden="true" /> : null}
              {index < lines.length - 1 ? "\n" : null}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

export function DocsPre({ children }: { children?: ReactNode }) {
  const child = Array.isArray(children) ? children.find((node) => isValidElement(node)) : children;
  const element = isValidElement<{ className?: string; children?: ReactNode }>(child) ? child : null;
  const lang = languageOf(element?.props.className);
  const source = textOf(element?.props.children ?? children);
  return <DocsCode source={source} lang={lang} />;
}
