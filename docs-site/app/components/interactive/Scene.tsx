import { ArrowCounterClockwise, CaretLeft, CaretRight, Pause, Play } from "@phosphor-icons/react";
import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Mascot, type MascotState } from "../../brand/components/Mascot";
import { cx } from "../../brand/components/cx";

export interface SceneStep {
  /** The one sentence a reader needs for this step. */
  text: string;
  /** How Ipso looks while this step is on screen. */
  mascot?: MascotState;
}

const StepIndex = createContext(0);

/** How long a step stays on screen: enough to read the sentence, then a beat to look at the picture. */
export function dwellMs(text: string): number {
  return Math.min(6500, Math.max(3400, 1900 + text.length * 50));
}

export function useStepIndex(): number {
  return useContext(StepIndex);
}

/** True from step `at` on. */
export function useShown(at: number): boolean {
  return useStepIndex() >= at;
}

/** A part of the picture that arrives at step `at`. It is marked as the focus while that step is on screen. */
export function Reveal({ at, className, children }: { at: number; className?: string; children?: ReactNode }) {
  const index = useStepIndex();
  return (
    <div className={cx("sc-reveal", className)} data-on={index >= at} data-now={index === at}>
      {children}
    </div>
  );
}

/** The kicker that names the figure (through its id), and Ipso in the corner. */
export function SceneHead({ id, label, mascot }: { id: string; label: string; mascot: MascotState }) {
  return (
    <div className="sc-head">
      <span id={id} className="sc-kicker">
        {label}
      </span>
      <Mascot className="sc-mascot" state={mascot} size={26} label="" />
    </div>
  );
}

function prefersReducedMotion(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
}

interface SceneProps {
  /** Names the figure for assistive technology and is shown as the kicker. */
  label: string;
  /** The headline. Wrap the words that matter in <mark>. */
  title: ReactNode;
  steps: readonly SceneStep[];
  children: ReactNode;
  className?: string;
}

/**
 * One animated diagram: a headline, a picture that builds up, and one sentence per step.
 * It starts when it scrolls into view, plays once, and stops on the last step.
 * With reduced motion it does not play: it shows the whole picture and every sentence.
 */
export function Scene({ label, title, steps, children, className }: SceneProps) {
  const last = steps.length - 1;
  const figure = useRef<HTMLElement>(null);
  const headId = useId();
  const fill = useRef<HTMLSpanElement>(null);
  const autoStarted = useRef(false);
  // The server sends the finished picture and every caption. Only enhance it after hydration.
  const [interactive, setInteractive] = useState(false);
  const [index, setIndex] = useState(last);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ended, setEnded] = useState(false);
  const [showAll, setShowAll] = useState(true);
  const [run, setRun] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setInteractive(true);
    if (prefersReducedMotion()) {
      autoStarted.current = true;
      setReducedMotion(true);
      setIndex(last);
      setShowAll(true);
      setEnded(true);
    } else {
      setIndex(0);
      setShowAll(false);
    }
    const node = figure.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      if (!autoStarted.current) {
        autoStarted.current = true;
        setPlaying(true);
      }
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        const seen = entry?.isIntersecting === true;
        setVisible(seen);
        if (!seen) {
          setPlaying(false);
          return;
        }
        if (!autoStarted.current && !prefersReducedMotion()) {
          autoStarted.current = true;
          setPlaying(true);
        }
      },
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [last]);

  const step = steps[index] ?? steps[0]!;
  const running = playing && visible;
  const atEnd = index >= last || ended;

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      if (index >= last) {
        setPlaying(false);
        setEnded(true);
        return;
      }
      setIndex(index + 1);
    }, dwellMs(step.text));
    return () => window.clearTimeout(timer);
  }, [running, index, last, step.text, run]);

  // The progress segment fills while the step plays. The Web Animations API keeps it free of inline style attributes.
  useEffect(() => {
    const node = fill.current;
    if (!running || !node || typeof node.animate !== "function" || prefersReducedMotion()) return;
    const animation = node.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: dwellMs(step.text), easing: "linear", fill: "both" });
    return () => animation.cancel();
  }, [running, index, step.text, run]);

  function goTo(next: number) {
    if (reducedMotion) return;
    const clamped = Math.min(Math.max(next, 0), last);
    setIndex(clamped);
    setPlaying(false);
    setEnded(clamped >= last);
    setShowAll(false);
  }

  function toggle() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (reducedMotion) {
      setIndex(last);
      setShowAll(true);
      setEnded(true);
      setPlaying(false);
      return;
    }
    if (index >= last) setIndex(0);
    setShowAll(false);
    setEnded(false);
    setVisible(true);
    setRun((value) => value + 1);
    setPlaying(true);
  }

  return (
    <StepIndex.Provider value={index}>
      <figure ref={figure} className={cx("sc", className)} aria-labelledby={headId}>
        <SceneHead id={headId} label={label} mascot={step.mascot ?? "idle"} />
        <p className="sc-title">{title}</p>
        <div className="sc-stage" aria-hidden="true">
          {children}
        </div>
        {showAll ? (
          <ol className="sc-all">
            {steps.map((item) => (
              <li key={item.text}>{item.text}</li>
            ))}
          </ol>
        ) : (
          <div className="sc-caption" aria-live="polite">
            <p key={`${index}-${run}`}>
              <span className="docs-sr">
                Step {index + 1} of {steps.length}.{" "}
              </span>
              {step.text}
              <span className="sc-caret" aria-hidden="true" />
            </p>
          </div>
        )}
        {interactive && <div className="sc-controls">
          <button type="button" className="sc-play" disabled={reducedMotion} onClick={toggle}>
            {playing ? <Pause size={14} weight="fill" aria-hidden="true" /> : atEnd ? <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" /> : <Play size={14} weight="fill" aria-hidden="true" />}
            {playing ? "Pause" : atEnd ? "Replay" : "Play"}
          </button>
          <div className="sc-segs">
            {steps.map((item, stepIndex) => {
              const now = stepIndex === index && (!showAll || stepIndex === last);
              return (
                <button
                  key={item.text}
                  type="button"
                  className="sc-seg"
                  data-state={stepIndex < index || (showAll && stepIndex < last) ? "done" : now ? "now" : "todo"}
                  aria-label={`Step ${stepIndex + 1} of ${steps.length}`}
                  aria-current={now ? "step" : undefined}
                  disabled={reducedMotion}
                  onClick={() => goTo(stepIndex)}
                >
                  <span ref={now ? fill : undefined} className="sc-seg-fill" />
                </button>
              );
            })}
          </div>
          <span className="sc-count" aria-hidden="true">
            {index + 1}/{steps.length}
          </span>
          <button type="button" className="sc-nav" aria-label="Previous step" disabled={reducedMotion || index === 0} onClick={() => goTo(index - 1)}>
            <CaretLeft size={14} weight="bold" aria-hidden="true" />
          </button>
          <button type="button" className="sc-nav" aria-label="Next step" disabled={reducedMotion || index === last} onClick={() => goTo(index + 1)}>
            <CaretRight size={14} weight="bold" aria-hidden="true" />
          </button>
        </div>}
      </figure>
    </StepIndex.Provider>
  );
}
