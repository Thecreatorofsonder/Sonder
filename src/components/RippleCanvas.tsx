import { useEffect, useRef } from "react";

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  speed: number;
  alpha: number;
}

export function RippleCanvas({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;
    let lastAmbient = 0;
    const ripples: Ripple[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = canvas.width = Math.max(1, Math.floor(rect.width * window.devicePixelRatio));
      height = canvas.height = Math.max(1, Math.floor(rect.height * window.devicePixelRatio));
    };
    resize();
    window.addEventListener("resize", resize);

    const spawn = (x: number, y: number, quiet = false) => {
      const dpr = window.devicePixelRatio || 1;
      if (ripples.length >= 4) ripples.shift();
      ripples.push({
        x: x * dpr,
        y: y * dpr,
        r: quiet ? 8 : 5,
        maxR: Math.min(width, height) * (quiet ? 0.16 : 0.2),
        speed: quiet ? 0.32 : 0.46,
        alpha: quiet ? 0.11 : 0.16,
      });
    };

    const onPointerDown = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) spawn(x, y);
    };
    window.addEventListener("pointerdown", onPointerDown);

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      if (now - lastAmbient > 7600) {
        lastAmbient = now;
        spawn(Math.random() * canvas.clientWidth, Math.random() * canvas.clientHeight, true);
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];
        ripple.r += ripple.speed;
        ripple.alpha *= 0.994;
        if (ripple.r > ripple.maxR || ripple.alpha < 0.01) {
          ripples.splice(i, 1);
          continue;
        }
        const progress = ripple.r / ripple.maxR;
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(27, 192, 186, ${(ripple.alpha * (1 - progress)).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
