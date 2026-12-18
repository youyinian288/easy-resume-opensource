import { cn } from "@/lib/utils";
import React, { PropsWithChildren } from "react";

interface DockProps
  extends PropsWithChildren<React.HTMLAttributes<HTMLDivElement>> {
  className?: string;
}

export function Dock({ children, className, ...props }: DockProps) {
  return (
    <div
      {...props}
      className={cn(
        "flex flex-col items-center gap-1.5 rounded-2xl border border-black/[0.08] bg-white/85 backdrop-blur-md p-1.5 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.14)]",
        className
      )}
    >
      <div className="flex flex-col items-center gap-1.5">{children}</div>
    </div>
  );
}

interface DockIconProps extends PropsWithChildren {
  className?: string;
  onClick?: () => void;
}

export function DockIcon({ children, className, onClick }: DockIconProps) {
  return (
    <div
      className={cn(
        "flex size-8 items-center justify-center rounded-xl bg-transparent text-muted-foreground transition-colors hover:bg-black/[0.06] hover:text-foreground",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
