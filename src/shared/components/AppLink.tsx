import { Link as RouterLink } from "@tanstack/react-router";
import {
  forwardRef,
  type AnchorHTMLAttributes,
  type PropsWithChildren,
} from "react";

type AppLinkProps = PropsWithChildren<
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
  }
>;

const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(function AppLink(
  { href, children, ...rest },
  ref
) {
  return (
    <RouterLink ref={ref} to={href} {...(rest as any)}>
      {children}
    </RouterLink>
  );
});

export default AppLink;
