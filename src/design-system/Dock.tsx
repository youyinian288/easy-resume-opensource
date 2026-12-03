import type { HTMLAttributes, PropsWithChildren } from "react";
import { motion } from "framer-motion";
import { cn } from "@/shared/utils/formatters";

interface DockProps extends PropsWithChildren<HTMLAttributes<HTMLDivElement>> {
  className?: string;
}

export function Dock({ children, className, ...rest }: DockProps) {
  return (
    <div
      {...rest}
      className={cn(
        "flex flex-col items-center gap-2 rounded-2xl bg-card/90 p-2.5 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.12)] ring-1 ring-border/60 backdrop-blur-xl dark:bg-card/95 dark:shadow-black/40",
        className
      )}
    >
      <div className="flex flex-col items-center gap-2">{children}</div>
    </div>
  );
}

interface DockIconProps extends PropsWithChildren {
  className?: string;
  onClick?: () => void;
}

export function DockIcon({ children, className, onClick }: DockIconProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      className={cn(
        "flex size-8 items-center justify-center rounded-xl bg-transparent text-foreground/80 transition-colors hover:bg-secondary/80 hover:text-foreground dark:text-foreground/80 dark:hover:bg-accent",
        className
      )}
    >
      {children}
    </motion.div>
  );
}
