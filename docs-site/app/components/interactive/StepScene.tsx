import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const STEP_MS = 2400;

interface StepFrame {
  index: number;
  reduced: boolean;
}

const Frame = createContext<StepFrame>({ index: 0, reduced: false });

export function useStepFrame(): StepFrame {
  return useContext(Frame);
}

export function stepClass(step: number): string {
  const { index, reduced } = useStepFrame();
  if (reduced) return "docs-node";
  if (step === index) return "docs-node is-active";
  if (step < index) return "docs-node is-done";
  return "docs-node";
}

export function StepScene({ label, steps, children }: { label: string; steps: readonly string[]; children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const reducedNow = query?.matches === true;
    setReduced(reducedNow);
    if (!reducedNow) setPlaying(true);
    if (!query?.addEventListener) return;
    const apply = () => setReduced(query.matches);
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (index >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex((value) => value + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index, steps.length]);

  function toggle() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (index >= steps.length - 1) setIndex(0);
    setPlaying(true);
  }

  const caption = steps[index] ?? "";

  return (
    <Frame.Provider value={{ index, reduced }}>
      <figure className="docs-scene">
        <figcaption className="docs-scene-caption">{label}</figcaption>
        <div className="docs-step-bar">
          <button type="button" className="docs-step-play" aria-pressed={playing} onClick={toggle}>
            {playing ? "Pause" : "Play"}
          </button>
          <span className="docs-step-count">
            {index + 1} of {steps.length}
          </span>
        </div>
        <div className="docs-step-picture" aria-hidden="true">
          {children}
        </div>
        <ol className="docs-steps">
          {steps.map((step, stepIndex) => (
            <li key={step} className={!reduced && stepIndex === index ? "is-active" : undefined} aria-current={!reduced && stepIndex === index ? "step" : undefined}>
              {step}
            </li>
          ))}
        </ol>
        <p className="docs-sr" aria-live="polite">
          {index + 1} of {steps.length}. {caption}
        </p>
      </figure>
    </Frame.Provider>
  );
}
