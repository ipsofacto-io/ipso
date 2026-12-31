/** A short case at the top of a reference page. Text takes `code` and [links](/path), as in Markdown. */
export interface UseCase {
  situation: string;
  problem: string;
  solution: string;
  steps: string[];
}

export const USE_CASE_TITLE = "When you need this";
export const USE_CASE_ID = "when-you-need-this";

/** The same chapter for the Markdown version of a page. */
export function useCaseMarkdown({ situation, problem, solution, steps }: UseCase): string {
  return [
    `## ${USE_CASE_TITLE}`,
    `**Situation:** ${situation}`,
    `**Problem:** ${problem}`,
    `**Solution:** ${solution}`,
    "**Steps:**",
    steps.map((step, index) => `${index + 1}. ${step}`).join("\n"),
  ].join("\n\n");
}
