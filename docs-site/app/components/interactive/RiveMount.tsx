import { useEffect, useRef, useState, type ReactNode } from "react";
import { Rive, RuntimeLoader } from "@rive-app/canvas";
import riveWasm from "@rive-app/canvas/rive.wasm?url";

interface RiveMountProps {
  src: string;
  artboard: string;
  stateMachine: string;
  label: string;
  fallback: ReactNode;
  onFail: () => void;
}

function fitCanvas(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.floor(rect.width * ratio));
  const height = Math.max(1, Math.floor(rect.height * ratio));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

export function RiveMount({ src, artboard, stateMachine, label, fallback, onFail }: RiveMountProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stopped = false;
    RuntimeLoader.setWasmUrl(riveWasm);
    RuntimeLoader.setWasmFallbackUrl(null);
    fitCanvas(canvas);
    const observer = new ResizeObserver(() => fitCanvas(canvas));
    observer.observe(canvas);
    const rive = new Rive({
      src,
      canvas,
      artboard,
      stateMachines: stateMachine,
      autoplay: true,
      onLoadError: () => {
        if (stopped) return;
        setFailed(true);
        onFail();
      },
    });
    return () => {
      stopped = true;
      observer.disconnect();
      rive.cleanup();
    };
  }, [artboard, onFail, src, stateMachine]);

  if (failed) return fallback;
  return <canvas ref={canvasRef} className="docs-scene-canvas" role="img" aria-label={label} />;
}
