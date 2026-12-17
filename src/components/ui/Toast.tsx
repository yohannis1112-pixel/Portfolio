"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X, CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
}

interface ToastProps {
  toast: Toast;
  onRemove: (id: string) => void;
}

const variantConfig: Record<
  ToastType,
  {
    icon: typeof CheckCircle2;
    iconWrapper: string;
    progressBar: string;
    borderAccent: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    iconWrapper:
      "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    progressBar: "bg-emerald-500",
    borderAccent: "border-l-emerald-500",
  },
  error: {
    icon: AlertCircle,
    iconWrapper:
      "bg-destructive/15 text-destructive dark:text-red-400 border-destructive/20",
    progressBar: "bg-destructive dark:bg-red-500",
    borderAccent: "border-l-destructive dark:border-l-red-500",
  },
  warning: {
    icon: AlertTriangle,
    iconWrapper:
      "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20",
    progressBar: "bg-amber-500",
    borderAccent: "border-l-amber-500",
  },
  info: {
    icon: Info,
    iconWrapper:
      "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20",
    progressBar: "bg-blue-500",
    borderAccent: "border-l-blue-500",
  },
};

export function Toast({ toast, onRemove }: ToastProps) {
  const duration = toast.duration ?? (toast.type === "error" ? 6000 : 4500);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(100);
  const remainingRef = useRef(duration);
  const lastTickRef = useRef<number | null>(null);

  const config = variantConfig[toast.type];
  const Icon = config.icon;

  useEffect(() => {
    if (duration <= 0) return;

    if (isPaused) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    let frameId: number;

    const tick = (now: number) => {
      if (lastTickRef.current !== null) {
        const elapsed = now - lastTickRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        setProgress((remainingRef.current / duration) * 100);
      }
      lastTickRef.current = now;

      if (remainingRef.current <= 0) {
        onRemove(toast.id);
        return;
      }

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [duration, isPaused, onRemove, toast.id]);

  return (
    <motion.div
      layout
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      initial={{ opacity: 0, x: 32, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 32, scale: 0.96 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={cn(
        "pointer-events-auto relative w-full overflow-hidden rounded-xl border border-border border-l-4 bg-card/95 text-card-foreground shadow-lg shadow-black/5 dark:shadow-black/30 backdrop-blur-md",
        config.borderAccent
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <div
          className={cn(
            "mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg border",
            config.iconWrapper
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-sm font-semibold leading-5 text-foreground">
            {toast.title}
          </p>
          {toast.description && (
            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
              {toast.description}
            </p>
          )}
        </div>

        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => onRemove(toast.id)}
          className="flex-shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {duration > 0 && (
        <div className="h-0.5 w-full bg-muted/60">
          <div
            className={cn("h-full transition-[width] duration-75 ease-linear", config.progressBar)}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </motion.div>
  );
}
