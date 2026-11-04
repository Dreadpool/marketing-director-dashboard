"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { LogOut, ChevronRight } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getWorkflowBySlug } from "@/lib/workflows";

interface Breadcrumb {
  label: string;
  href: string;
}

function getBreadcrumbs(pathname: string): Breadcrumb[] {
  const crumbs: Breadcrumb[] = [{ label: "Dashboard", href: "/" }];

  if (pathname === "/") return crumbs;

  if (pathname.startsWith("/workflows")) {
    crumbs.push({ label: "Workflows", href: "/workflows" });

    const slug = pathname.split("/workflows/")[1];
    if (slug) {
      const workflow = getWorkflowBySlug(slug);
      crumbs.push({
        label: workflow?.title ?? slug,
        href: pathname,
      });
    }
  }

  return crumbs;
}

export function TopBar() {
  const pathname = usePathname();
  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-6">
      <nav className="flex min-w-0 items-center gap-1 text-sm">
        {breadcrumbs.map((crumb, i) => {
          const isLast = i === breadcrumbs.length - 1;
          return (
            <span
              key={crumb.href}
              className={
                isLast
                  ? "flex min-w-0 items-center gap-1"
                  : "hidden shrink-0 items-center gap-1 sm:flex"
              }
            >
              {i > 0 && (
                <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:block" />
              )}
              {isLast ? (
                <span className="truncate font-medium text-foreground">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex shrink-0 items-center gap-3">
        <button
          aria-label="Sign out"
          title="Sign out"
          className="text-muted-foreground hover:text-foreground"
          onClick={async () => {
            await fetch("/api/auth/logout", { method: "POST" });
            location.assign("/login");
          }}
        >
          <LogOut className="size-4" />
        </button>
        <Avatar className="h-7 w-7">
          <AvatarFallback className="bg-gold/15 text-xs font-medium text-gold">
            BP
          </AvatarFallback>
        </Avatar>
      </div>
    </div>
  );
}
