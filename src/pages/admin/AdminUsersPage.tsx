import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Eye, EyeOff, Plus, Search, Shield, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminMutations, useAdminUsers } from "@/hooks/useAdmin";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AppRole } from "@/types/auth";

const ALL_ROLES: AppRole[] = ["user", "mentor", "instructor", "admin"];

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data: users = [], isLoading, error, refetch } = useAdminUsers();
  const { grantRole, revokeRole, setPortfolioVisibility } = useAdminMutations(userId ?? undefined);

  const [search, setSearch] = useState("");
  const [selectedRoleByUser, setSelectedRoleByUser] = useState<Record<string, AppRole>>({});
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(({ profile }) => {
      return (
        profile.full_name.toLowerCase().includes(q) ||
        (profile.username ?? "").toLowerCase().includes(q) ||
        profile.location.toLowerCase().includes(q)
      );
    });
  }, [users, search]);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  const handleGrant = async (targetUserId: string) => {
    const role = selectedRoleByUser[targetUserId] ?? "mentor";
    setBanner(null);
    try {
      await grantRole.mutateAsync({ targetUserId, role });
      setBanner({ type: "success", text: t("admin.roleUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleRevoke = async (targetUserId: string, role: AppRole) => {
    setBanner(null);
    try {
      await revokeRole.mutateAsync({ targetUserId, role });
      setBanner({ type: "success", text: t("admin.roleUpdated") });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("status.errorGeneric");
      setBanner({
        type: "error",
        text: msg === "CANNOT_REMOVE_OWN_ADMIN" ? t("admin.cannotRemoveOwnAdmin") : msg,
      });
    }
  };

  const handleTogglePortfolio = async (portfolioId: string, nextPublic: boolean) => {
    setBanner(null);
    try {
      await setPortfolioVisibility.mutateAsync({ portfolioId, isPublic: nextPublic });
      setBanner({ type: "success", text: t("admin.portfolioModerated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.usersTitle")}
        description={t("admin.usersSubtitle")}
      />

      {banner && (
        <div
          className={
            banner.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800"
              : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          {banner.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("admin.searchUsersPlaceholder")}
          className="pl-9"
        />
      </div>

      <div className="space-y-4">
        {filtered.map(({ profile, roles, portfolio }) => {
          const availableToAdd = ALL_ROLES.filter((r) => !roles.includes(r));
          const chosenRole = selectedRoleByUser[profile.id] ?? availableToAdd[0] ?? "mentor";

          return (
            <Card key={profile.id}>
              <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-brand-ink">
                      {profile.full_name || "—"}
                    </p>
                    {profile.username && (
                      <span className="text-xs font-mono text-brand-muted">
                        @{profile.username}
                      </span>
                    )}
                    <Badge variant={profile.onboarding_completed ? "teal" : "warning"}>
                      {profile.onboarding_completed
                        ? t("admin.onboardingDone")
                        : t("admin.onboardingPending")}
                    </Badge>
                  </div>
                  <p className="text-xs text-brand-muted">
                    {profile.location || "—"} · {profile.occupation || "—"} ·{" "}
                    <span className="font-mono">{profile.id.slice(0, 8)}</span>
                  </p>

                  {/* Assigned Roles */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {roles.map((role) => (
                      <Badge
                        key={role}
                        variant={role === "admin" ? "purple" : role === "mentor" ? "teal" : "navy"}
                        className="gap-1"
                      >
                        <Shield className="h-3 w-3" />
                        {role}
                        {role !== "user" && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(profile.id, role)}
                            className="ml-0.5 rounded-full p-0.5 hover:bg-black/10"
                            aria-label={`${t("admin.removeRole")} ${role}`}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Add Role Control */}
                  {availableToAdd.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={chosenRole}
                        onChange={(e) =>
                          setSelectedRoleByUser((prev) => ({
                            ...prev,
                            [profile.id]: e.target.value as AppRole,
                          }))
                        }
                        className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs text-brand-ink"
                        aria-label={t("admin.roleLabel")}
                      >
                        {availableToAdd.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={grantRole.isPending}
                        onClick={() => handleGrant(profile.id)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t("admin.addRole")}
                      </Button>
                    </div>
                  )}

                  {/* Portfolio Moderation Control */}
                  {portfolio ? (
                    <Button
                      type="button"
                      size="sm"
                      variant={portfolio.is_public ? "outline" : "ghost"}
                      disabled={setPortfolioVisibility.isPending}
                      onClick={() => handleTogglePortfolio(portfolio.id, !portfolio.is_public)}
                    >
                      {portfolio.is_public ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5 text-amber-700" />
                          {t("admin.hidePortfolio")}
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5 text-brand-teal" />
                          {t("admin.showPortfolio")}
                        </>
                      )}
                    </Button>
                  ) : (
                    <Badge variant="outline">
                      {t("admin.portfolioModeration")}: {t("admin.noPortfolio")}
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
