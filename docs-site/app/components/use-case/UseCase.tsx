import type { ReactNode } from "react";

import { USE_CASE_ID, USE_CASE_TITLE, type UseCase as Case } from "./model";
import { LOOKUP_ID, type PageCase } from "./pages";

function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\[[^\]]+\]\(\/(?!\/)[\w/.#-]*\))/).map((part, index) => {
    const link = /^\[([^\]]+)\]\((\/(?!\/)[\w/.#-]*)\)$/.exec(part);
    if (link) return <a key={index} href={link[2]}>{link[1]}</a>;
    return part.startsWith("`") ? <code key={index}>{part.slice(1, -1)}</code> : part;
  });
}

export function UseCase({ useCase }: { useCase: Case }) {
  const { situation, problem, solution, steps } = useCase;
  return (
    <>
      <h2 id={USE_CASE_ID}>{USE_CASE_TITLE}</h2>
      <p><strong>Situation:</strong> {inline(situation)}</p>
      <p><strong>Problem:</strong> {inline(problem)}</p>
      <p><strong>Solution:</strong> {inline(solution)}</p>
      <p><strong>Steps:</strong></p>
      <ol>
        {steps.map((step) => <li key={step}>{inline(step)}</li>)}
      </ol>
    </>
  );
}

/** Opens a page whose own text can't hold the case, and gives that text a heading. */
export function PageCaseIntro({ useCase, note, lookup }: PageCase) {
  return (
    <>
      <UseCase useCase={useCase} />
      {note ? <p>{note}</p> : null}
      <h2 id={LOOKUP_ID}>{lookup}</h2>
    </>
  );
}
