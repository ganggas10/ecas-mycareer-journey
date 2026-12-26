import { Outlet } from "react-router-dom";
import { Logo } from "@/components/common/Logo";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <LanguageSwitcher />
      </div>
      <main className="container flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
