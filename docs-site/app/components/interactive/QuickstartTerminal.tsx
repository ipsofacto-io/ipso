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

  return (
    <section className="docs-terminal" aria-label="Quickstart terminal">
      <ol className="docs-terminal-steps">
        {QUICKSTART_STEPS.map((item, index) => (
          <li key={item.command}>
            <button
              type="button"
              aria-current={index === step ? "step" : undefined}
              onClick={() => {
                setStep(index);
                setCopied(false);
              }}
            >
              {index + 1}. {item.command}
            </button>
          </li>
        ))}
      </ol>
      <div className="docs-terminal-panel">
        <div className="docs-terminal-bar">
          <code>{current.command}</code>
          <button
            type="button"
            onClick={() => {
              void copyText(current.command).then((ok) => setCopied(ok));
            }}
          >
            {copied ? "Copied" : "Copy command"}
          </button>
        </div>
        <pre>
          <code>{current.output}</code>
        </pre>
        <p>{current.note}</p>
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
      </div>
    </section>
  );
}
