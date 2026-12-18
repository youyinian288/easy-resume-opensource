
import type { CSSProperties } from "react"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
      style={{
        "--success-bg": "hsl(var(--success-soft))",
        "--success-border": "hsl(var(--success) / 0.25)",
        "--success-text": "hsl(var(--success))",
        "--warning-bg": "hsl(var(--warning-soft))",
        "--warning-border": "hsl(var(--warning) / 0.25)",
        "--warning-text": "hsl(var(--warning))",
        "--error-bg": "hsl(var(--destructive-soft))",
        "--error-border": "hsl(var(--destructive-text) / 0.25)",
        "--error-text": "hsl(var(--destructive-text))",
        ...props.style,
      } as CSSProperties}
    />
  )
}

export { Toaster }
