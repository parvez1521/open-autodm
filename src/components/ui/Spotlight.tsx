"use client";

/**
 * Adapted from 21st.dev component: @honestui/honest-spotlight (id: 49416)
 * Soft pointer-tracking spotlight that illuminates card borders and surfaces
 * across a grid, disabled automatically on touch devices and reduced motion.
 */

import {
  useEffect,
  useState,
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { cn } from "@/lib/utils";

const SPRING_MOUSE = {
  stiffness: 200,
  damping: 15,
  mass: 0.3,
} as const;

function useHoverCapable() {
  const [canHover, setCanHover] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setCanHover(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return canHover;
}

type PointerListener = (point: { x: number; y: number } | null) => void;

type SpotlightContextValue = {
  subscribe: (listener: PointerListener) => () => void;
  size: number;
  borderColor: string;
  fillColor: string;
  enabled: boolean;
};

const SpotlightContext = createContext<SpotlightContextValue | null>(null);

const EDGE_FADE =
  "linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent)";
const EDGE_FADE_Y =
  "linear-gradient(to bottom, transparent, #000 32px, #000 calc(100% - 32px), transparent)";
const GLOW_MASK: CSSProperties = {
  maskImage: `${EDGE_FADE}, ${EDGE_FADE_Y}`,
  maskComposite: "intersect",
  WebkitMaskImage: `${EDGE_FADE}, ${EDGE_FADE_Y}`,
  WebkitMaskComposite: "source-in",
};

export interface SpotlightProps {
  children?: ReactNode;
  className?: string;
  size?: number;
  color?: string;
  borderColor?: string;
  cardColor?: string;
  glow?: boolean;
}

export function Spotlight({
  children,
  className,
  size = 440,
  color = "color-mix(in oklab, var(--primary) 10%, transparent)",
  borderColor = "color-mix(in oklab, var(--primary) 55%, transparent)",
  cardColor = "color-mix(in oklab, var(--foreground) 3%, transparent)",
  glow = true,
}: SpotlightProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const canHover = useHoverCapable();
  const enabled = canHover && !reduce;

  const listeners = useRef(new Set<PointerListener>());
  const subscribe = useCallback((listener: PointerListener) => {
    listeners.current.add(listener);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacity = useMotionValue(0);
  const sx = useSpring(x, SPRING_MOUSE);
  const sy = useSpring(y, SPRING_MOUSE);
  const sOpacity = useSpring(opacity, { stiffness: 200, damping: 30 });
  const background = useMotionTemplate`radial-gradient(${size / 2}px circle at ${sx}px ${sy}px, ${color}, transparent 70%)`;

  const frame = useRef(0);
  const last = useRef<{ x: number; y: number } | null>(null);

  const flush = useCallback(() => {
    frame.current = 0;
    for (const listener of listeners.current) listener(last.current);
  }, []);

  const schedule = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(flush);
  }, [flush]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || event.pointerType !== "mouse") return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    if (opacity.get() === 0) {
      sx.jump(localX);
      sy.jump(localY);
    }
    x.set(localX);
    y.set(localY);
    opacity.set(1);
    last.current = { x: event.clientX, y: event.clientY };
    schedule();
  };

  const onPointerLeave = () => {
    opacity.set(0);
    last.current = null;
    schedule();
  };

  const value = useMemo(
    () => ({ subscribe, size, borderColor, fillColor: cardColor, enabled }),
    [subscribe, size, borderColor, cardColor, enabled]
  );

  return (
    <SpotlightContext.Provider value={value}>
      <div
        ref={ref}
        data-slot="spotlight"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className={cn("relative isolate", className)}
      >
        {glow && enabled ? (
          <motion.div
            aria-hidden
            style={{ ...GLOW_MASK, background, opacity: sOpacity }}
            className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
          />
        ) : null}
        {children}
      </div>
    </SpotlightContext.Provider>
  );
}

const BORDER_MASK: CSSProperties = {
  padding: 1,
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
};

export function SpotlightCard({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) {
  const context = useContext(SpotlightContext);
  const ref = useRef<HTMLDivElement>(null);
  const borderRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!context?.enabled) return;
    return context.subscribe((point) => {
      const card = ref.current;
      if (!card) return;
      const layers = [borderRef.current, fillRef.current];
      if (!point) {
        for (const layer of layers) if (layer) layer.style.opacity = "0";
        return;
      }
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--spotlight-x", `${point.x - rect.left}px`);
      card.style.setProperty("--spotlight-y", `${point.y - rect.top}px`);
      for (const layer of layers) if (layer) layer.style.opacity = "1";
    });
  }, [context]);

  const radius = (context?.size ?? 440) / 2;
  const gradient = (color: string, reach: number) =>
    `radial-gradient(${radius}px circle at var(--spotlight-x, -999px) var(--spotlight-y, -999px), ${color}, transparent ${reach}%)`;

  return (
    <div
      ref={ref}
      data-slot="spotlight-card"
      className={cn(
        "surface-elevated relative isolate rounded-2xl transition-colors",
        className
      )}
    >
      {context?.enabled ? (
        <>
          <div
            ref={fillRef}
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] opacity-0 transition-opacity duration-300"
            style={{ background: gradient(context.fillColor, 70) }}
          />
          <div
            ref={borderRef}
            aria-hidden
            className="pointer-events-none absolute -inset-px -z-10 rounded-[inherit] opacity-0 transition-opacity duration-300"
            style={{ ...BORDER_MASK, background: gradient(context.borderColor, 100) }}
          />
        </>
      ) : null}
      {children}
    </div>
  );
}
