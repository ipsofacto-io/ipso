/** Small pieces shared by the scenes and the interactive blocks. */

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function dayMonth(iso: string): [number, number] {
  const [, month, day] = iso.split("-").map(Number) as [number, number, number];
  return [day, month];
}

/** "2026-03-01" reads as "1 Mar". */
export function shortDate(iso: string): string {
  const [day, month] = dayMonth(iso);
  return `${day} ${MONTHS[month - 1]}`;
}

/** The class that places a mark at this date on the 2026 axis. scenes.css defines the dates in use. */
export function onAxis(iso: string): string {
  const [day, month] = dayMonth(iso);
  return `sc-on-${MONTHS[month - 1]!.toLowerCase()}-${day}`;
}

export function Tick({ off = false }: { off?: boolean }) {
  return (
    <svg className="sc-tick" data-off={off} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" />
      <path d="M4.6 8.2 L7 10.4 L11.4 5.8" />
    </svg>
  );
}
