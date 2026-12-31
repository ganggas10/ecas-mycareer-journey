import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Heart,
  Loader2,
  MapPin,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useCompanyFavoriteTalents,
  useCompanyInvitations,
  useCompanyJobs,
  useCompanyMutations,
  useMyCompany,
  useOpenTalents,
} from "@/hooks/useCompany";
import type { OpenTalentItem } from "@/services/company.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export default function CompanyTalentsPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data: company, isLoading: compLoading } = useMyCompany(userId ?? undefined);
  const isVerified = company?.verification_status === "verified";

  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("");
  const [location, setLocation] = useState("");
  const [expFilter, setExpFilter] = useState("all");
  const [onlyCertified, setOnlyCertified] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [inviting, setInviting] = useState<OpenTalentItem | null>(null);
  const [inviteForm, setInviteForm] = useState({ jobId: "", message: "" });

  const { data: talents = [], isLoading: talentsLoading, error, refetch } = useOpenTalents(
    Boolean(isVerified),
    { search, skill, location },
  );
  const { data: jobs = [] } = useCompanyJobs(company?.id);
  const { data: sentInvitations = [] } = useCompanyInvitations(company?.id);
  const { data: favoriteIds = [] } = useCompanyFavoriteTalents(company?.id);
  const { sendInvitation, toggleFavoriteTalent } = useCompanyMutations(
    userId ?? undefined,
    company?.id,
  );

  const displayedTalents = talents.filter((tl) => {
    if (expFilter !== "all" && tl.experience_level !== expFilter) return false;
    if (onlyCertified && tl.verified_certificates_count === 0) return false;
    if (onlyFavorites && !favoriteIds.includes(tl.candidate_user_id)) return false;
    return true;
  });

  if (compLoading) return <LoadingSpinner />;
  if (!company) return <ErrorState message={t("status.errorGeneric")} />;

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviting || inviteForm.message.trim().length < 10) return;
    setBanner(null);
    try {
      await sendInvitation.mutateAsync({
        candidateUserId: inviting.candidate_user_id,
        jobId: inviteForm.jobId || null,
        message: inviteForm.message,
      });
      setInviting(null);
      setInviteForm({ jobId: "", message: "" });
      setBanner({ type: "success", text: t("company.invitationSentSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={t("company.talentsTitle")}
        description={t("company.talentsSubtitle")}
      />

      <div className="container space-y-6 py-8">
        {!isVerified ? (
          <Card className="border-amber-200 bg-amber-50/70">
            <CardContent className="flex items-start gap-3 p-6 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-bold">{t("company.verifiedOnlyTalentsTitle")}</p>
                <p className="mt-1 text-xs">{t("company.verifiedOnlyTalentsDesc")}</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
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

            {/* Search & Filters */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("company.searchTalentPlaceholder")}
                  className="pl-9"
                />
              </div>
              <Input
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
                placeholder={t("company.filterSkillPlaceholder")}
              />
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t("company.filterLocationPlaceholder")}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={expFilter}
                onChange={(e) => setExpFilter(e.target.value)}
                className="h-9 rounded-lg border border-input bg-white px-3 text-xs"
              >
                <option value="all">{t("company.allExperienceFilter")}</option>
                <option value="no_experience">No Experience</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="experienced">Experienced</option>
              </select>
              <Button
                size="sm"
                variant={onlyCertified ? "navy" : "outline"}
                onClick={() => setOnlyCertified((v) => !v)}
              >
                <Award className="h-3.5 w-3.5" />
                {t("company.onlyCertifiedFilter")}
              </Button>
              <Button
                size="sm"
                variant={onlyFavorites ? "teal" : "outline"}
                onClick={() => setOnlyFavorites((v) => !v)}
              >
                <Heart className="h-3.5 w-3.5" />
                {t("company.favoriteTalentsTab")} ({favoriteIds.length})
              </Button>
            </div>

            {talentsLoading ? (
              <LoadingSpinner />
            ) : error ? (
              <ErrorState
                message={error instanceof Error ? error.message : t("status.errorGeneric")}
                onRetry={() => void refetch()}
              />
            ) : displayedTalents.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Sparkles className="mx-auto h-10 w-10 text-brand-muted" />
                  <p className="mt-3 text-sm font-semibold text-brand-ink">
                    {t("company.noTalentsFound")}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">{t("company.noTalentsHint")}</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {displayedTalents.map((talent) => {
                  const alreadyInvited = sentInvitations.some(
                    (i) => i.candidate_user_id === talent.candidate_user_id && i.status === "pending",
                  );
                  const isFav = favoriteIds.includes(talent.candidate_user_id);
                  return (
                    <Card key={talent.candidate_user_id}>
                      <CardContent className="space-y-3 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <ProfileAvatar
                              src={talent.avatar_url}
                              name={talent.full_name}
                              size="md"
                            />
                            <div>
                              <p className="text-sm font-bold text-brand-navy">
                                {talent.full_name}
                              </p>
                              <p className="text-xs text-brand-muted">
                                {talent.headline || talent.experience_level}
                              </p>
                              {talent.location && (
                                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-brand-muted">
                                  <MapPin className="h-3 w-3" />
                                  {talent.location}
                                </p>
                              )}
                            </div>
                          </div>
                          <Badge variant="teal">{t("portfolio.openToWorkBadge")}</Badge>
                        </div>

                        {talent.professional_summary && (
                          <p className="line-clamp-2 text-xs leading-relaxed text-brand-ink">
                            {talent.professional_summary}
                          </p>
                        )}

                        {talent.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {talent.skills.slice(0, 6).map((s) => (
                              <Badge key={s} variant="outline">
                                {s}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-4 text-xs text-brand-muted">
                          <span className="inline-flex items-center gap-1">
                            <FolderKanban className="h-3.5 w-3.5 text-brand-teal" />
                            {t("company.approvedProjectsCount", {
                              count: talent.approved_projects_count,
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3.5 w-3.5 text-brand-purple" />
                            {t("company.verifiedCertsCount", {
                              count: talent.verified_certificates_count,
                            })}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            variant={isFav ? "navy" : "outline"}
                            size="sm"
                            disabled={toggleFavoriteTalent.isPending}
                            onClick={() =>
                              void toggleFavoriteTalent.mutateAsync({
                                candidateUserId: talent.candidate_user_id,
                                currentlyFav: isFav,
                              })
                            }
                          >
                            <Heart className={`h-3.5 w-3.5 ${isFav ? "fill-current" : ""}`} />
                            {isFav ? t("company.favoritedLabel") : t("company.favoriteButton")}
                          </Button>
                          <Button variant="outline" size="sm" asChild>
                            <a
                              href={`/portfolio/${talent.public_slug}`}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              {t("portfolio.openPublicButton")}
                            </a>
                          </Button>
                          <Button
                            variant="teal"
                            size="sm"
                            disabled={alreadyInvited}
                            onClick={() => {
                              setInviting(talent);
                              setInviteForm({ jobId: "", message: "" });
                            }}
                          >
                            <Send className="h-3.5 w-3.5" />
                            {alreadyInvited
                              ? t("company.alreadyInvited")
                              : t("company.inviteTalentButton")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Invite Talent Dialog */}
      <Dialog open={Boolean(inviting)} onOpenChange={(open) => !open && setInviting(null)}>
        <DialogContent>
          <DialogTitle>
            {t("company.inviteDialogTitle", { name: inviting?.full_name ?? "" })}
          </DialogTitle>
          <DialogDescription>{t("company.inviteDialogDesc")}</DialogDescription>

          <form onSubmit={handleSendInvite} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>{t("company.inviteSelectJob")}</Label>
              <select
                value={inviteForm.jobId}
                onChange={(e) => setInviteForm({ ...inviteForm, jobId: e.target.value })}
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">{t("company.inviteGeneralOption")}</option>
                {jobs
                  .filter((j) => j.status === "open")
                  .map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("company.inviteMessageLabel")} *</Label>
              <Textarea
                required
                minLength={10}
                rows={4}
                value={inviteForm.message}
                onChange={(e) => setInviteForm({ ...inviteForm, message: e.target.value })}
                placeholder={t("company.inviteMessagePlaceholder")}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setInviting(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={sendInvitation.isPending}>
                {sendInvitation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {t("company.sendInviteSubmit")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
