import { Check, Copy } from "@phosphor-icons/react";
import { useState } from "react";

import { QUICKSTART_STEPS } from "./quickstart";

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function QuickstartTerminal() {
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = QUICKSTART_STEPS[step] ?? QUICKSTART_STEPS[0]!;
  const labels = ["Install", "Init", "Check"];

  return (
    <section className="docs-terminal" aria-label="Quickstart terminal">
      <div className="docs-terminal-steps" aria-label="Steps">
        {QUICKSTART_STEPS.map((item, index) => (
          <button
            type="button"
            key={item.command}
            aria-current={index === step ? "step" : undefined}
            aria-label={`${index + 1}. ${item.command}`}
            onClick={() => {
              setStep(index);
              setCopied(false);
            }}
          >
            {labels[index] ?? item.command}
          </button>
        ))}
      </div>
      <div className="docs-code docs-term">
        <div className="docs-code-bar">
          <span className="docs-term-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="docs-code-title">Shell</span>
          <button
            type="button"
            className="docs-code-copy"
            aria-label={copied ? "Copied" : "Copy command"}
            onClick={() => {
              void copyText(current.command).then((ok) => setCopied(ok));
            }}
          >
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          </button>
        </div>
        <pre className="docs-term-screen">
          <code>
            <span className="docs-term-prompt">$ </span>
            {current.command}
            <span className="docs-term-caret" aria-hidden="true" />
            {"\n"}
            <span className="docs-term-stdout">{current.output}</span>
          </code>
        </pre>
      </div>
      <p className="docs-terminal-note">{current.note}</p>
      <div className="docs-terminal-nav">
          <button
            type="button"
            onClick={() => {
              setStep((value) => Math.max(0, value - 1));
              setCopied(false);
            }}
            disabled={step === 0}
          >
            Previous step
          </button>
          <button
            type="button"
            onClick={() => {
              setStep((value) => Math.min(QUICKSTART_STEPS.length - 1, value + 1));
              setCopied(false);
            }}
            disabled={step === QUICKSTART_STEPS.length - 1}
          >
            Next step
          </button>
      </div>
    </section>
  );
}
