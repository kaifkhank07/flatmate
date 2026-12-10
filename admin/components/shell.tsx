"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { brand } from "@/brand.config";
import { nav } from "@/lib/nav";
import { initializeAdminAuth } from "@/lib/api";
import Sidebar from "./sidebar";
import Topbar from "./topbar";
import { MobileBar, MobileTabs } from "./mobile-nav";
import CommandPalette from "./command-palette";
import PageWipe from "./page-wipe";
import Cursor from "./cursor";

/**
 * App chrome shared by every page: sidebar, topbar, mobile header,
 * bottom tab bar, ⌘K palette, route curtain and cursor.
 */
export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const title = nav.find((n) => n.href === path)?.label ?? brand.name;

  useEffect(() => { setNavOpen(false); }, [path]);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      const admin = await initializeAdminAuth();
      if (!active) return;

      if (!admin) {
        router.replace("/");
        return;
      }

      if (path.startsWith("/super-admin") && admin.role !== "super_admin") {
        router.replace("/admin/dashboard");
        return;
      }

      setAuthReady(true);
    };

    verifySession();

    const handleSessionExpired = () => {
      if (!active) return;
      setAuthReady(false);
      router.replace("/");
    };

    window.addEventListener("admin_auth_expired", handleSessionExpired);
    return () => {
      active = false;
      window.removeEventListener("admin_auth_expired", handleSessionExpired);
    };
  }, [path, router]);

  useEffect(() => {
    if (!brand.features.commandPalette) return;
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCmdOpen((o) => !o); }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--canvas)] text-[var(--ink-3)] text-sm font-medium">
        Verifying admin session…
      </div>
    );
  }

  return (
    <>
      <PageWipe />
      <Cursor />
      <div className="shell">
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
        <main className="main">
          <MobileBar title={title} onMenu={() => setNavOpen(!navOpen)} onSearch={() => setCmdOpen(true)} />
          <Topbar onSearch={() => setCmdOpen(true)} />
          {children}
        </main>
      </div>
      {/* <MobileTabs /> */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} /> 
    </>
  );
}
