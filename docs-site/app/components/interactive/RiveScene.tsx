import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

export interface RiveSceneProps {
  file?: string;
  artboard: string;
  stateMachine: string;
  label: string;
  children: ReactNode;
}

interface MountProps {
  src: string;
  artboard: string;
  stateMachine: string;
  label: string;
  fallback: ReactNode;
  onFail: () => void;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    const apply = () => setReduced(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return reduced;
}

export function RiveScene({ file, artboard, stateMachine, label, children }: RiveSceneProps) {
  const reduced = useReducedMotion();
  const host = useRef<HTMLElement>(null);
  const [available, setAvailable] = useState(false);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [Mount, setMount] = useState<ComponentType<MountProps> | null>(null);

  useEffect(() => {
    if (reduced || !file) return;
    let cancelled = false;
    fetch(file, { method: "HEAD" })
      .then((response) => {
        if (!cancelled) setAvailable(response.ok);
      })
      .catch(() => {
        if (!cancelled) setAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, [file, reduced]);

  useEffect(() => {
    const node = host.current;
    if (!available || !node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setVisible(true);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [available]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    void import("./RiveMount").then((mod) => {
      if (!cancelled) setMount(() => mod.RiveMount);
    });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const showCanvas = Boolean(file) && !reduced && available && visible && Mount && !failed;

  return (
    <figure className="docs-scene" ref={host} data-artboard={artboard} data-state-machine={stateMachine}>
      <figcaption className="docs-scene-caption">{label}</figcaption>
      {showCanvas && Mount ? (
        <Mount src={file ?? ""} artboard={artboard} stateMachine={stateMachine} label={label} fallback={children} onFail={() => setFailed(true)} />
      ) : (
        children
      )}
    </figure>
  );
}
