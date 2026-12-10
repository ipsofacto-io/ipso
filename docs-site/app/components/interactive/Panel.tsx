import { useId, type ReactNode } from "react";

import type { MascotState } from "../../brand/components/Mascot";
import { cx } from "../../brand/components/cx";
import { SceneHead } from "./Scene";

interface PanelProps {
  /** Names the figure for assistive technology and is shown as the kicker. */
  label: string;
  /** The headline. Wrap the words that matter in <mark>. */
  title: ReactNode;
  mascot: MascotState;
  children: ReactNode;
  className?: string;
}

/** An interactive block in the style of the scenes: the reader picks, and the picture and the answers follow. */
export function Panel({ label, title, mascot, children, className }: PanelProps) {
  const headId = useId();
  return (
    <figure className={cx("sc sc-panel", className)} aria-labelledby={headId}>
      <SceneHead id={headId} label={label} mascot={mascot} />
      <p className="sc-title">{title}</p>
      {children}
    </figure>
  );
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: ReactNode;
  /** The name a screen reader announces, when the label holds more than a name. */
  name?: string;
}

interface ChoiceProps<T extends string> {
  legend: ReactNode;
  options: readonly ChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/** A group of radio buttons drawn as pills, or as cards with the sc-picks class. */
export function Choice<T extends string>({ legend, options, value, onChange, className }: ChoiceProps<T>) {
  const group = useId();
  return (
    <fieldset className={cx("sc-choice", className)}>
      <legend className="sc-label">{legend}</legend>
      <div className="sc-choice-opts">
        {options.map((option) => (
          <label key={option.value} className="sc-opt">
            <input type="radio" name={group} value={option.value} aria-label={option.name} checked={option.value === value} onChange={() => onChange(option.value)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
