import { Outlet } from "react-router-dom";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";

export function AuthLayout() {
  return (
    <div className="flex min-h-[100dvh] w-full max-w-full flex-col bg-background">
      <div className="container flex h-14 sm:h-16 items-center justify-between gap-2">
        <Logo />
        <ThemeToggle />
      </div>
      <main className="container flex flex-1 items-center justify-center py-8 sm:py-10">
        <div className="w-full min-w-0 max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
