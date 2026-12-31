import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNavigation } from "@/components/layout/MobileNavigation";

const SIDEBAR_STORAGE_KEY = "mcj_sidebar_collapsed";

function getInitialCollapsed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function DashboardLayout() {
  const { pathname } = useLocation();
  const isAdminPath = pathname.startsWith("/admin");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState<boolean>(getInitialCollapsed);

  const toggleDesktopCollapse = () => {
    setDesktopCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  // Close drawer on Escape key & lock body scroll while mobile drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className="flex min-h-[100dvh] w-full max-w-full bg-background">
      {/* Tablet Compact Icon Sidebar (768px - 1023px) */}
      <div className="sticky top-0 hidden h-[100dvh] shrink-0 md:block lg:hidden">
        <Sidebar collapsed />
      </div>

      {/* Desktop Collapsible Sidebar (1024px+) */}
      <div className="sticky top-0 hidden h-[100dvh] shrink-0 lg:block">
        <Sidebar collapsed={desktopCollapsed} onToggleCollapse={toggleDesktopCollapse} />
      </div>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div className="relative flex h-full max-w-[85vw] bg-card shadow-card">
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-2.5 top-2.5 inline-flex h-10 w-10 items-center justify-center rounded-lg text-brand-muted hover:bg-muted hover:text-brand-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <button
            type="button"
            aria-label="Close navigation backdrop"
            className="flex-1 bg-brand-navy/50 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header variant="dashboard" onOpenMobileSidebar={() => setDrawerOpen(true)} />
        <main className="min-w-0 flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-10">
          {isAdminPath ? (
            <div className="container py-4 sm:py-6">
              <Outlet />
            </div>
          ) : (
            <Outlet />
          )}
        </main>
        <MobileNavigation />
      </div>
    </div>
  );
}
