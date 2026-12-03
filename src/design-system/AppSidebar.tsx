import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
} from "react";
import { Slot } from "@radix-ui/react-slot";
import { PanelLeft } from "lucide-react";
import { Button } from "@/design-system/Button";
import { Sheet, SheetContent } from "@/design-system/Sheet";
import { useViewportMobile } from "@/shared/hooks/useViewportMobile";
import { cn } from "@/shared/utils/formatters";

const SIDEBAR_WIDTH_DESKTOP = "16rem";
const SIDEBAR_WIDTH_MOBILE = "18rem";
const SIDEBAR_WIDTH_COLLAPSED = "3rem";
const TOGGLE_SHORTCUT_KEY = "b";

interface SidebarContextValue {
  open: boolean;
  setOpen: (next: boolean | ((prev: boolean) => boolean)) => void;
  mobileOpen: boolean;
  setMobileOpen: (next: boolean) => void;
  isMobile: boolean;
  toggle: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebarContext() {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error("Sidebar components must be rendered inside SidebarProvider.");
  }
  return ctx;
}

export const SidebarProvider = forwardRef<
  HTMLDivElement,
  ComponentProps<"div"> & {
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
  }
>(
  (
    {
      defaultOpen = true,
      open: controlledOpen,
      onOpenChange,
      className,
      style,
      children,
      ...rest
    },
    ref
  ) => {
    const isMobile = useViewportMobile();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);

    const open = controlledOpen ?? uncontrolledOpen;
    const setOpen = useCallback(
      (next: boolean | ((prev: boolean) => boolean)) => {
        const resolved = typeof next === "function" ? next(open) : next;
        if (onOpenChange) {
          onOpenChange(resolved);
        } else {
          setUncontrolledOpen(resolved);
        }
      },
      [open, onOpenChange]
    );

    const toggle = useCallback(() => {
      if (isMobile) {
        setMobileOpen((prev) => !prev);
      } else {
        setOpen((prev) => !prev);
      }
    }, [isMobile, setOpen]);

    useEffect(() => {
      const onKeyDown = (event: KeyboardEvent) => {
        if (
          event.key === TOGGLE_SHORTCUT_KEY &&
          (event.metaKey || event.ctrlKey)
        ) {
          event.preventDefault();
          toggle();
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [toggle]);

    const contextValue = useMemo<SidebarContextValue>(
      () => ({
        open,
        setOpen,
        mobileOpen,
        setMobileOpen,
        isMobile,
        toggle,
      }),
      [open, setOpen, mobileOpen, isMobile, toggle]
    );

    return (
      <SidebarContext.Provider value={contextValue}>
        <div
          ref={ref}
          style={
            {
              "--sidebar-width": SIDEBAR_WIDTH_DESKTOP,
              "--sidebar-width-icon": SIDEBAR_WIDTH_COLLAPSED,
              ...style,
            } as CSSProperties
          }
          className={cn("flex min-h-svh w-full", className)}
          {...rest}
        >
          {children}
        </div>
      </SidebarContext.Provider>
    );
  }
);
SidebarProvider.displayName = "SidebarProvider";

export const Sidebar = forwardRef<
  HTMLDivElement,
  ComponentProps<"div"> & {
    side?: "left" | "right";
    collapsible?: "icon" | "offcanvas" | "none";
  }
>(({ side = "left", collapsible = "icon", className, children, ...rest }, ref) => {
  const { isMobile, mobileOpen, setMobileOpen, open } = useSidebarContext();

  if (isMobile) {
    return (
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side={side}
          style={{ "--sidebar-width": SIDEBAR_WIDTH_MOBILE } as CSSProperties}
          className="w-[--sidebar-width] bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden"
        >
          <div className="flex h-full w-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  const widthClass =
    collapsible === "icon" && !open
      ? "w-[--sidebar-width-icon]"
      : collapsible === "offcanvas" && !open
        ? "w-0 overflow-hidden"
        : "w-[--sidebar-width]";

  return (
    <aside
      ref={ref}
      data-state={open ? "expanded" : "collapsed"}
      className={cn(
        "hidden shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-linear md:flex",
        widthClass,
        className
      )}
      {...rest}
    >
      {children}
    </aside>
  );
});
Sidebar.displayName = "Sidebar";

export const SidebarTrigger = forwardRef<
  HTMLButtonElement,
  ComponentProps<typeof Button>
>(({ className, onClick, ...rest }, ref) => {
  const { toggle } = useSidebarContext();
  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      className={cn("h-7 w-7", className)}
      onClick={(e) => {
        onClick?.(e);
        toggle();
      }}
      {...rest}
    >
      <PanelLeft />
      <span className="sr-only">Toggle Sidebar</span>
    </Button>
  );
});
SidebarTrigger.displayName = "SidebarTrigger";

function simpleSidebarSlot(baseClass: string, displayName: string) {
  const Comp = forwardRef<HTMLDivElement, ComponentProps<"div">>(
    ({ className, ...rest }, ref) => (
      <div ref={ref} className={cn(baseClass, className)} {...rest} />
    )
  );
  Comp.displayName = displayName;
  return Comp;
}

export const SidebarHeader = simpleSidebarSlot(
  "flex flex-col gap-2 p-2",
  "SidebarHeader"
);
export const SidebarFooter = simpleSidebarSlot(
  "flex flex-col gap-2 p-2",
  "SidebarFooter"
);
export const SidebarContent = simpleSidebarSlot(
  "flex min-h-0 flex-1 flex-col gap-2 overflow-auto",
  "SidebarContent"
);
export const SidebarGroup = simpleSidebarSlot(
  "relative flex w-full min-w-0 flex-col p-2",
  "SidebarGroup"
);
export const SidebarGroupContent = simpleSidebarSlot(
  "w-full text-sm",
  "SidebarGroupContent"
);

export const SidebarMenu = forwardRef<HTMLUListElement, ComponentProps<"ul">>(
  ({ className, ...rest }, ref) => (
    <ul
      ref={ref}
      className={cn("flex w-full min-w-0 flex-col gap-1", className)}
      {...rest}
    />
  )
);
SidebarMenu.displayName = "SidebarMenu";

export const SidebarMenuItem = forwardRef<HTMLLIElement, ComponentProps<"li">>(
  ({ className, ...rest }, ref) => (
    <li
      ref={ref}
      className={cn("group/menu-item relative", className)}
      {...rest}
    />
  )
);
SidebarMenuItem.displayName = "SidebarMenuItem";

export const SidebarMenuButton = forwardRef<
  HTMLButtonElement,
  ComponentProps<"button"> & {
    asChild?: boolean;
    isActive?: boolean;
  }
>(({ asChild = false, isActive = false, className, ...rest }, ref) => {
  const Element = asChild ? Slot : "button";
  const { open } = useSidebarContext();

  return (
    <Element
      ref={ref}
      data-active={isActive}
      className={cn(
        "flex w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-none ring-sidebar-ring transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground",
        !open && "justify-center",
        className
      )}
      {...rest}
    />
  );
});
SidebarMenuButton.displayName = "SidebarMenuButton";
