import type { AnchorHTMLAttributes, ReactNode } from "react";
import { toHash } from "./navigation";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string | { pathname?: string | null };
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
  children?: ReactNode;
};

/** Hand-in version of next/link: a plain link to the page behind the "#". */
export default function Link({ href, prefetch, replace, scroll, onClick, ...rest }: Props) {
  void prefetch; void scroll;
  const target = toHash(typeof href === "string" ? href : href.pathname ?? "/");
  return <a {...rest} href={target} onClick={event => {
    onClick?.(event);
    if (replace && !event.defaultPrevented) { event.preventDefault(); window.location.replace(target); }
  }} />;
}
