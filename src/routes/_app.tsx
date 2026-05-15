import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { BookOpen, Library, CalendarCheck, LogOut, Shield } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { user, loading, signOut } = useAuth();
  const [checked, setChecked] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    if (!loading) {
      if (!user) {
        window.location.href = "/auth";
      } else {
        setChecked(true);
        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle()
          .then(({ data }) => setIsAdmin(!!data));
      }
    }
  }, [loading, user]);

  if (!checked) {
    return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  }

  const nav = [
    { to: "/", label: "The Shelf", icon: Library },
    { to: "/tracker", label: "Monthly Tracker", icon: CalendarCheck },
    ...(isAdmin ? [{ to: "/admin", label: "Admin", icon: Shield }] : []),
  ];

  return (
    <div className="flex min-h-screen w-full">
      <aside className="flex w-72 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
        <div className="flex items-center gap-3 px-6 py-6 border-b border-sidebar-primary/30">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-sidebar-primary">
            <BookOpen className="h-5 w-5 text-sidebar-primary-foreground" />
          </div>
          <div className="leading-tight">
            <div className="font-display text-2xl">Gachuuri's</div>
            <div className="text-xs uppercase tracking-[0.2em] text-sidebar-foreground/70">Library</div>
          </div>
        </div>
        <nav className="flex-1 space-y-2 px-4 py-6">
          {nav.map((item) => {
            const active = path === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-md px-4 py-3 text-sm font-semibold transition-all ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="m-4 rounded-md border border-sidebar-primary/40 bg-sidebar-accent p-4 text-xs">
          <div className="mb-2 truncate font-semibold text-sidebar-foreground">{user?.email}</div>
          <button
            onClick={async () => { await signOut(); window.location.href = "/auth"; }}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-sidebar-primary px-3 py-2 text-sm font-semibold text-sidebar-primary-foreground hover:opacity-90"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 bg-background">
        <Outlet />
      </main>
    </div>
  );
}
