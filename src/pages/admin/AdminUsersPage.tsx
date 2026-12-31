import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Save,
  Search,
  Shield,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminMutations, useAdminUsers } from "@/hooks/useAdmin";
import {
  adminService,
  type AdminUserFullDetail,
  type AdminUserItem,
} from "@/services/admin.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";
import type { AppRole } from "@/types/auth";

const ALL_ROLES: AppRole[] = ["user", "mentor", "instructor", "company", "admin"];

function resolveSingleRole(roles: AppRole[]): AppRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("company")) return "company";
  if (roles.includes("instructor")) return "instructor";
  if (roles.includes("mentor")) return "mentor";
  return "user";
}

export default function AdminUsersPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data: users = [], isLoading, error, refetch } = useAdminUsers();
  const { setUserRole, setPortfolioVisibility, setAccountStatus, updateUserProfile } =
    useAdminMutations(userId ?? undefined);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [roleFilter, setRoleFilter] = useState<"all" | AppRole>("all");
  const [selectedRoleByUser, setSelectedRoleByUser] = useState<Record<string, AppRole>>({});
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Deep user detail modal
  const [inspectTarget, setInspectTarget] = useState<AdminUserItem | null>(null);
  const [detailData, setDetailData] = useState<AdminUserFullDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Edit profile modal
  const [editTarget, setEditTarget] = useState<AdminUserItem | null>(null);
  const [editForm, setEditForm] = useState({
    full_name: "",
    location: "",
    occupation: "",
    education_level: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter(({ profile, roles }) => {
      const singleRole = resolveSingleRole(roles);
      const accStatus = profile.account_status ?? "active";
      if (statusFilter !== "all" && accStatus !== statusFilter) return false;
      if (roleFilter !== "all" && singleRole !== roleFilter) return false;
      if (!q) return true;
      return (
        profile.full_name.toLowerCase().includes(q) ||
        (profile.username ?? "").toLowerCase().includes(q) ||
        profile.location.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter, roleFilter]);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  const isId = i18n.language === "id";
  const locale = isId ? "id-ID" : "en-US";

  const handleSaveRole = async (targetUserId: string, nextRole: AppRole) => {
    setBanner(null);
    try {
      await setUserRole.mutateAsync({ targetUserId, role: nextRole });
      setBanner({ type: "success", text: t("admin.roleUpdated") });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("status.errorGeneric");
      setBanner({
        type: "error",
        text: msg === "CANNOT_REMOVE_OWN_ADMIN" ? t("admin.cannotRemoveOwnAdmin") : msg,
      });
    }
  };

  const handleToggleAccountStatus = async (
    targetUserId: string,
    nextStatus: "active" | "suspended",
  ) => {
    setBanner(null);
    try {
      await setAccountStatus.mutateAsync({ targetUserId, status: nextStatus });
      setBanner({ type: "success", text: t("admin.accountStatusUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const openInspect = async (item: AdminUserItem) => {
    setInspectTarget(item);
    setDetailData(null);
    setLoadingDetail(true);
    try {
      const res = await adminService.getUserFullDetail(item.profile.id);
      setDetailData(res);
    } catch {
      setDetailData(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const openEdit = (item: AdminUserItem) => {
    setEditTarget(item);
    setEditForm({
      full_name: item.profile.full_name,
      location: item.profile.location,
      occupation: item.profile.occupation,
      education_level: item.profile.education_level,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setBanner(null);
    try {
      await updateUserProfile.mutateAsync({
        targetUserId: editTarget.profile.id,
        ...editForm,
      });
      setEditTarget(null);
      setBanner({ type: "success", text: t("admin.userProfileUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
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

      <div className="container space-y-5 pb-8">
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

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("admin.searchUsersPlaceholder")}
              className="pl-9"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="h-10 rounded-lg border border-border bg-white px-3 text-sm text-brand-ink"
          >
            <option value="all">{t("company.allStatusesFilter")}</option>
            <option value="active">{t("admin.accountActive")}</option>
            <option value="suspended">{t("admin.accountSuspended")}</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
            className="h-10 rounded-lg border border-border bg-white px-3 text-sm text-brand-ink"
          >
            <option value="all">{t("admin.allRolesFilter")}</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-4">
          {filtered.map((item) => {
            const { profile, roles, portfolio } = item;
            const currentRole = resolveSingleRole(roles);
            const chosenRole = selectedRoleByUser[profile.id] ?? currentRole;
            const isRoleChanged = chosenRole !== currentRole;
            const isSelf = profile.id === userId;
            const accStatus = profile.account_status ?? "active";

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
                      <Badge
                        variant={
                          currentRole === "admin"
                            ? "purple"
                            : currentRole === "company" || currentRole === "mentor"
                              ? "teal"
                              : "navy"
                        }
                        className="gap-1"
                      >
                        <Shield className="h-3 w-3" />
                        {currentRole}
                      </Badge>
                      <Badge variant={accStatus === "active" ? "teal" : "destructive"}>
                        {accStatus === "active"
                          ? t("admin.accountActive")
                          : t("admin.accountSuspended")}
                      </Badge>
                      {currentRole === "user" && (
                        <Badge variant={profile.onboarding_completed ? "outline" : "warning"}>
                          {profile.onboarding_completed
                            ? t("admin.onboardingDone")
                            : t("admin.onboardingPending")}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-brand-muted">
                      {profile.location || "—"} · {profile.occupation || "—"} ·{" "}
                      <span className="font-mono">{profile.id.slice(0, 8)}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => void openInspect(item)}>
                      <Eye className="h-3.5 w-3.5" />
                      {t("admin.inspectUserButton")}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>

                    {!isSelf && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={setAccountStatus.isPending}
                        onClick={() =>
                          void handleToggleAccountStatus(
                            profile.id,
                            accStatus === "active" ? "suspended" : "active",
                          )
                        }
                      >
                        {accStatus === "active" ? (
                          <>
                            <Ban className="h-3.5 w-3.5 text-red-600" />
                            {t("admin.suspendAccount")}
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-brand-teal" />
                            {t("admin.activateAccount")}
                          </>
                        )}
                      </Button>
                    )}

                    {/* Single Role Selector (1 account = 1 role strictly) */}
                    <div className="flex items-center gap-1.5">
                      <select
                        value={chosenRole}
                        disabled={isSelf}
                        onChange={(e) =>
                          setSelectedRoleByUser((prev) => ({
                            ...prev,
                            [profile.id]: e.target.value as AppRole,
                          }))
                        }
                        className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs text-brand-ink disabled:opacity-60"
                        aria-label={t("admin.roleLabel")}
                      >
                        {ALL_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSelf || !isRoleChanged || setUserRole.isPending}
                        onClick={() => void handleSaveRole(profile.id, chosenRole)}
                      >
                        <Save className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {portfolio && (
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
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Deep User Inspector Dialog */}
      <Dialog open={Boolean(inspectTarget)} onOpenChange={(o) => !o && setInspectTarget(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogTitle>{inspectTarget?.profile.full_name || "Detail Pengguna"}</DialogTitle>
          <DialogDescription>
            {inspectTarget?.profile.occupation || "—"} · {inspectTarget?.profile.location || "—"}
          </DialogDescription>

          {loadingDetail ? (
            <LoadingSpinner />
          ) : !detailData ? (
            <p className="py-6 text-sm text-brand-muted">{t("status.errorGeneric")}</p>
          ) : (
            <div className="mt-4 space-y-5 text-xs">
              {/* XP & Wallet Summary */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-brand-surface p-3">
                  <p className="text-brand-muted">XP (Total / Tersedia)</p>
                  <p className="mt-1 text-base font-bold text-brand-navy">
                    {detailData.xpBalance?.total_earned ?? 0} /{" "}
                    {detailData.xpBalance?.available_xp ?? 0} XP
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-brand-surface p-3">
                  <p className="text-brand-muted">Saldo Wallet</p>
                  <p className="mt-1 text-base font-bold text-brand-teal">
                    {formatCurrency(detailData.wallet?.available_balance ?? 0, "IDR", locale)}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-brand-surface p-3">
                  <p className="text-brand-muted">Roadmap Aktif</p>
                  <p className="mt-1 font-bold text-brand-ink">
                    {detailData.roadmap
                      ? `${detailData.roadmap.completed_milestones}/${detailData.roadmap.total_milestones} milestone`
                      : "—"}
                  </p>
                </div>
              </div>

              {/* Assessments */}
              <div className="space-y-1.5">
                <p className="font-bold text-brand-navy">
                  Asesmen Selesai ({detailData.assessments.length})
                </p>
                {detailData.assessments.length === 0 ? (
                  <p className="text-brand-muted">—</p>
                ) : (
                  <div className="space-y-1">
                    {detailData.assessments.map((a) => (
                      <div
                        key={a.id}
                        className="flex justify-between rounded-lg border border-border px-3 py-2"
                      >
                        <span>{isId ? a.title_id : a.title_en}</span>
                        <Badge variant="teal">{a.total_score}%</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Enrollments */}
              <div className="space-y-1.5">
                <p className="font-bold text-brand-navy">
                  Progres Kursus ({detailData.enrollments.length})
                </p>
                {detailData.enrollments.length === 0 ? (
                  <p className="text-brand-muted">—</p>
                ) : (
                  <div className="space-y-1">
                    {detailData.enrollments.map((e, i) => (
                      <div
                        key={i}
                        className="flex justify-between rounded-lg border border-border px-3 py-2"
                      >
                        <span>{isId ? e.course_title_id : e.course_title_en}</span>
                        <Badge variant="outline">{e.progress_percentage}%</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Certificates */}
              <div className="space-y-1.5">
                <p className="font-bold text-brand-navy">
                  Sertifikat ({detailData.certificates.length})
                </p>
                {detailData.certificates.length === 0 ? (
                  <p className="text-brand-muted">—</p>
                ) : (
                  <div className="space-y-1">
                    {detailData.certificates.map((c) => (
                      <div
                        key={c.certificate_number}
                        className="flex justify-between rounded-lg border border-border px-3 py-2"
                      >
                        <span>{c.course_title_id}</span>
                        <span className="font-mono text-brand-muted">{c.certificate_number}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent XP & Reward Transactions */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p className="font-bold text-brand-navy">Riwayat XP Terbaru</p>
                  {detailData.recentXpTransactions.length === 0 ? (
                    <p className="text-brand-muted">—</p>
                  ) : (
                    detailData.recentXpTransactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex justify-between rounded-lg border border-border px-2.5 py-1.5"
                      >
                        <span className="truncate">{tx.activity_code}</span>
                        <span className="font-semibold text-brand-teal">
                          {tx.xp_amount > 0 ? `+${tx.xp_amount}` : tx.xp_amount} XP
                        </span>
                      </div>
                    ))
                  )}
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-brand-navy">Riwayat Transaksi Wallet</p>
                  {detailData.recentRewardTransactions.length === 0 ? (
                    <p className="text-brand-muted">—</p>
                  ) : (
                    detailData.recentRewardTransactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.id}
                        className="flex justify-between rounded-lg border border-border px-2.5 py-1.5"
                      >
                        <span className="truncate">{tx.transaction_type}</span>
                        <span className="font-semibold">
                          {formatCurrency(tx.amount, "IDR", locale)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit User Profile Modal */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent>
          <DialogTitle>{t("admin.editUserTitle")}</DialogTitle>
          <DialogDescription>{editTarget?.profile.username || editTarget?.profile.id}</DialogDescription>

          <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
            <div className="space-y-1">
              <Label>{t("onboarding.fullNameLabel")}</Label>
              <Input
                required
                value={editForm.full_name}
                onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("company.fields.location")}</Label>
              <Input
                value={editForm.location}
                onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("onboarding.occupationLabel")}</Label>
              <Input
                value={editForm.occupation}
                onChange={(e) => setEditForm({ ...editForm, occupation: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("onboarding.educationLabel")}</Label>
              <Input
                value={editForm.education_level}
                onChange={(e) => setEditForm({ ...editForm, education_level: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={updateUserProfile.isPending}>
                {updateUserProfile.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
