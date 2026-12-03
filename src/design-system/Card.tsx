import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/shared/utils/formatters";

function createDivSurface(baseClass: string, displayName: string) {
  const Component = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
    ({ className, ...rest }, ref) => (
      <div ref={ref} className={cn(baseClass, className)} {...rest} />
    )
  );
  Component.displayName = displayName;
  return Component;
}

export const Card = createDivSurface(
  "rounded-lg border bg-card text-card-foreground shadow-sm",
  "Card"
);
export const CardHeader = createDivSurface(
  "flex flex-col space-y-1.5 p-6",
  "CardHeader"
);
export const CardContent = createDivSurface("p-6 pt-0", "CardContent");
export const CardFooter = createDivSurface(
  "flex items-center p-6 pt-0",
  "CardFooter"
);

export const CardTitle = forwardRef<
  HTMLHeadingElement,
  HTMLAttributes<HTMLHeadingElement>
>(({ className, ...rest }, ref) => (
  <h3
    ref={ref}
    className={cn(
      "text-2xl font-semibold leading-none tracking-tight",
      className
    )}
    {...rest}
  />
));
CardTitle.displayName = "CardTitle";

export const CardDescription = forwardRef<
  HTMLParagraphElement,
  HTMLAttributes<HTMLParagraphElement>
>(({ className, ...rest }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...rest}
  />
));
CardDescription.displayName = "CardDescription";
