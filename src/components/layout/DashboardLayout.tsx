import { useState } from "react";
import { Outlet } from "react-router-dom";
import { X } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { MobileNavigation } from "@/components/layout/MobileNavigation";

export function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header variant="dashboard" onOpenMobileSidebar={() => setDrawerOpen(true)} />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <Sidebar />
        </div>

        {/* Mobile Drawer Sidebar */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="relative flex h-full bg-white shadow-card">
              <Sidebar onNavigate={() => setDrawerOpen(false)} />
              <button
                type="button"
                aria-label="Close sidebar"
                onClick={() => setDrawerOpen(false)}
                className="absolute right-3 top-3 rounded-lg p-1.5 text-brand-muted hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div
              className="flex-1 bg-brand-navy/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
          </div>
        )}

        <main className="flex-1 pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>
      <MobileNavigation />
    </div>
  );
}
