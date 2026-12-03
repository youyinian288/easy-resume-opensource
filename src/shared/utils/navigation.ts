import { useLocation, useNavigate } from "@tanstack/react-router";

type RouteTarget =
  | string
  | {
      to: string;
      params?: Record<string, string>;
      search?: Record<string, unknown>;
      hash?: string;
    };

export function useRouter() {
  const navigate = useNavigate();
  const toOptions = (target: RouteTarget) =>
    typeof target === "string" ? { to: target } : target;

  return {
    push: (target: RouteTarget) => navigate(toOptions(target) as any),
    replace: (target: RouteTarget) =>
      navigate({ ...toOptions(target), replace: true } as any),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => window.location.reload(),
  };
}

export function usePathname(): string {
  return useLocation({
    select: (loc) => loc.pathname,
  });
}

export function redirect(to: string): never {
  if (typeof window !== "undefined") {
    window.location.href = to;
  }
  throw new Error(`Redirected to ${to}`);
}

export function notFound(): never {
  throw new Error("Not Found");
}

export function navigateToWorkbench(
  router: Pick<ReturnType<typeof useRouter>, "push">,
  id: string
): void {
  const destination = `/app/workbench/${id}`;
  router.push({ to: "/app/workbench/$id", params: { id } });
  requestAnimationFrame(() => {
    if (window.location.pathname !== destination) {
      window.location.assign(destination);
    }
  });
}
