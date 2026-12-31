import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { parseStringList, platformCmsService } from "@/services/platform-cms.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function AdminCommunityContentPage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId } = useAuth();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"mentors" | "community" | "articles">("mentors");
  const [banner, setBanner] = useState<string | null>(null);

  const { data: mentors = [], isLoading: mLoading } = useQuery({
    queryKey: ["admin-mentors"],
    queryFn: () => platformCmsService.listMentors(),
  });
  const { data: communities = [], isLoading: cLoading } = useQuery({
    queryKey: ["admin-communities"],
    queryFn: () => platformCmsService.listCommunities(),
  });
  const { data: posts = [] } = useQuery({
    queryKey: ["admin-community-posts"],
    queryFn: () => platformCmsService.listCommunityPosts(),
  });
  const { data: articles = [], isLoading: aLoading } = useQuery({
    queryKey: ["admin-career-articles"],
    queryFn: () => platformCmsService.listCareerArticles(false),
  });

  const [mentorForm, setMentorForm] = useState({
    full_name: "",
    title: "",
    company: "",
    expertiseText: "",
    bio: "",
    session_info: "",
    contact_url: "",
    is_verified: true,
  });

  const [commForm, setCommForm] = useState({
    name: "",
    category: "technology",
    description: "",
  });

  const [articleForm, setArticleForm] = useState({
    title: "",
    category: "career_tips",
    excerpt: "",
    content: "",
    cover_image_url: "",
    is_published: true,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-mentors"] });
    qc.invalidateQueries({ queryKey: ["admin-communities"] });
    qc.invalidateQueries({ queryKey: ["admin-community-posts"] });
    qc.invalidateQueries({ queryKey: ["admin-career-articles"] });
  };

  const saveMentorMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveMentor({
        full_name: mentorForm.full_name,
        title: mentorForm.title,
        company: mentorForm.company,
        expertise: mentorForm.expertiseText.split(",").map((s) => s.trim()).filter(Boolean),
        bio: mentorForm.bio,
        session_info: mentorForm.session_info,
        contact_url: mentorForm.contact_url || null,
        is_verified: mentorForm.is_verified,
        is_active: true,
      }),
    onSuccess: () => {
      invalidate();
      setMentorForm({
        full_name: "",
        title: "",
        company: "",
        expertiseText: "",
        bio: "",
        session_info: "",
        contact_url: "",
        is_verified: true,
      });
      setBanner(isId ? "Mentor berhasil disimpan." : "Mentor saved.");
    },
  });

  const toggleMentorVerifyMut = useMutation({
    mutationFn: (m: (typeof mentors)[number]) =>
      platformCmsService.saveMentor({
        id: m.id,
        full_name: m.full_name,
        title: m.title,
        company: m.company,
        expertise: parseStringList(m.expertise),
        bio: m.bio,
        session_info: m.session_info,
        contact_url: m.contact_url,
        is_verified: !m.is_verified,
        is_active: m.is_active,
      }),
    onSuccess: invalidate,
  });

  const deleteMentorMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteMentor(id),
    onSuccess: invalidate,
  });

  const saveCommMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveCommunity({
        name: commForm.name,
        category: commForm.category,
        description: commForm.description,
        is_active: true,
      }),
    onSuccess: () => {
      invalidate();
      setCommForm({ name: "", category: "technology", description: "" });
      setBanner(isId ? "Komunitas berhasil dibuat." : "Community created.");
    },
  });

  const togglePostMut = useMutation({
    mutationFn: (vars: { id: string; hidden: boolean }) =>
      platformCmsService.setPostHidden(vars.id, vars.hidden),
    onSuccess: invalidate,
  });

  const toggleCommentMut = useMutation({
    mutationFn: (vars: { id: string; hidden: boolean }) =>
      platformCmsService.setCommentHidden(vars.id, vars.hidden),
    onSuccess: invalidate,
  });

  const saveArticleMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveCareerArticle(userId!, {
        title: articleForm.title,
        category: articleForm.category,
        excerpt: articleForm.excerpt,
        content: articleForm.content,
        cover_image_url: articleForm.cover_image_url || null,
        is_published: articleForm.is_published,
      }),
    onSuccess: () => {
      invalidate();
      setArticleForm({
        title: "",
        category: "career_tips",
        excerpt: "",
        content: "",
        cover_image_url: "",
        is_published: true,
      });
      setBanner(isId ? "Artikel karier berhasil disimpan." : "Career article saved.");
    },
  });

  const deleteArticleMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteCareerArticle(id),
    onSuccess: invalidate,
  });

  if (mLoading || cLoading || aLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.communityContentTitle")}
        description={t("admin.communityContentSubtitle")}
      />

      <div className="container space-y-5 pb-8">
        {banner && (
          <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={tab === "mentors" ? "navy" : "outline"} onClick={() => setTab("mentors")}>
            <ShieldCheck className="h-4 w-4" />
            {isId ? "Manajemen Mentor" : "Mentors"} ({mentors.length})
          </Button>
          <Button size="sm" variant={tab === "community" ? "navy" : "outline"} onClick={() => setTab("community")}>
            <Users className="h-4 w-4" />
            {isId ? "Komunitas & Moderasi" : "Communities & Moderation"} ({communities.length})
          </Button>
          <Button size="sm" variant={tab === "articles" ? "navy" : "outline"} onClick={() => setTab("articles")}>
            <FileText className="h-4 w-4" />
            {isId ? "Artikel Karier" : "Career Articles"} ({articles.length})
          </Button>
        </div>

        {/* TAB 1: MENTORS */}
        {tab === "mentors" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">{isId ? "Tambah Mentor" : "Add Mentor"}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!mentorForm.full_name.trim()) return;
                    void saveMentorMut.mutateAsync();
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <Label>{t("onboarding.fullNameLabel")} *</Label>
                    <Input
                      required
                      value={mentorForm.full_name}
                      onChange={(e) => setMentorForm({ ...mentorForm, full_name: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>{isId ? "Peran / Jabatan" : "Role / Title"}</Label>
                      <Input
                        value={mentorForm.title}
                        onChange={(e) => setMentorForm({ ...mentorForm, title: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>{isId ? "Perusahaan" : "Company"}</Label>
                      <Input
                        value={mentorForm.company}
                        onChange={(e) => setMentorForm({ ...mentorForm, company: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "Keahlian (pisah koma)" : "Expertise (comma-separated)"}</Label>
                    <Input
                      value={mentorForm.expertiseText}
                      onChange={(e) => setMentorForm({ ...mentorForm, expertiseText: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "Info Sesi Mentoring" : "Mentoring Session Info"}</Label>
                    <Input
                      value={mentorForm.session_info}
                      onChange={(e) => setMentorForm({ ...mentorForm, session_info: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Bio</Label>
                    <Textarea
                      rows={3}
                      value={mentorForm.bio}
                      onChange={(e) => setMentorForm({ ...mentorForm, bio: e.target.value })}
                    />
                  </div>
                  <Button type="submit" variant="teal" className="w-full" disabled={saveMentorMut.isPending}>
                    {saveMentorMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {t("actions.save")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-3 lg:col-span-7">
              {mentors.map((m) => (
                <Card key={m.id}>
                  <CardContent className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-brand-navy">{m.full_name}</p>
                        <Badge variant={m.is_verified ? "teal" : "warning"}>
                          {m.is_verified ? "Verified" : "Unverified"}
                        </Badge>
                      </div>
                      <p className="text-xs text-brand-muted">
                        {m.title} {m.company ? `· ${m.company}` : ""}
                      </p>
                      <p className="text-xs text-brand-ink">{m.session_info}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void toggleMentorVerifyMut.mutateAsync(m)}
                      >
                        {m.is_verified ? (isId ? "Cabut Verifikasi" : "Unverify") : isId ? "Verifikasi" : "Verify"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        onClick={() => void deleteMentorMut.mutateAsync(m.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: COMMUNITIES & POSTS MODERATION */}
        {tab === "community" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{isId ? "Tambah Grup Komunitas" : "Create Community"}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!commForm.name.trim()) return;
                    void saveCommMut.mutateAsync();
                  }}
                  className="grid gap-3 md:grid-cols-4"
                >
                  <Input
                    required
                    placeholder={isId ? "Nama komunitas" : "Community name"}
                    value={commForm.name}
                    onChange={(e) => setCommForm({ ...commForm, name: e.target.value })}
                  />
                  <Input
                    placeholder={isId ? "Kategori" : "Category"}
                    value={commForm.category}
                    onChange={(e) => setCommForm({ ...commForm, category: e.target.value })}
                  />
                  <Input
                    placeholder={isId ? "Deskripsi singkat" : "Short description"}
                    value={commForm.description}
                    onChange={(e) => setCommForm({ ...commForm, description: e.target.value })}
                  />
                  <Button type="submit" variant="teal" disabled={saveCommMut.isPending}>
                    <Plus className="h-4 w-4" />
                    {t("actions.save")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {isId ? "Moderasi Postingan & Komentar Komunitas" : "Moderate Community Posts & Comments"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {posts.length === 0 ? (
                  <p className="text-sm text-brand-muted">
                    {isId ? "Belum ada postingan diskusi di komunitas." : "No discussion posts yet."}
                  </p>
                ) : (
                  posts.map((post) => (
                    <div key={post.id} className="space-y-2 rounded-xl border border-border p-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="navy">{post.community_name}</Badge>
                          <span className="font-bold text-brand-ink">{post.title}</span>
                          <span className="text-brand-muted">oleh {post.author_name}</span>
                          {post.is_hidden && <Badge variant="destructive">Disembunyikan</Badge>}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void togglePostMut.mutateAsync({ id: post.id, hidden: !post.is_hidden })
                          }
                        >
                          {post.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                          {post.is_hidden ? (isId ? "Tampilkan" : "Unhide") : isId ? "Sembunyikan" : "Hide"}
                        </Button>
                      </div>
                      <p className="text-brand-muted">{post.content}</p>
                      {post.comments.length > 0 && (
                        <div className="space-y-1 border-t border-border pt-2">
                          {post.comments.map((c) => (
                            <div key={c.id} className="flex items-center justify-between gap-2">
                              <span>
                                <strong>{c.author_name}:</strong> {c.content}{" "}
                                {c.is_hidden && <em className="text-red-600">(hidden)</em>}
                              </span>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  void toggleCommentMut.mutateAsync({ id: c.id, hidden: !c.is_hidden })
                                }
                              >
                                {c.is_hidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: CAREER ARTICLES CMS */}
        {tab === "articles" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">{isId ? "Buat Artikel Karier" : "Create Career Article"}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!articleForm.title.trim()) return;
                    void saveArticleMut.mutateAsync();
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <Label>{isId ? "Judul Artikel" : "Article Title"} *</Label>
                    <Input
                      required
                      value={articleForm.title}
                      onChange={(e) => setArticleForm({ ...articleForm, title: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{t("portfolio.projectCategoryLabel")}</Label>
                    <Input
                      value={articleForm.category}
                      onChange={(e) => setArticleForm({ ...articleForm, category: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "URL Gambar Sampul (Opsional)" : "Cover Image URL"}</Label>
                    <Input
                      type="url"
                      value={articleForm.cover_image_url}
                      onChange={(e) => setArticleForm({ ...articleForm, cover_image_url: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "Ringkasan Singkat" : "Excerpt"}</Label>
                    <Textarea
                      rows={2}
                      value={articleForm.excerpt}
                      onChange={(e) => setArticleForm({ ...articleForm, excerpt: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "Isi Artikel" : "Article Content"} *</Label>
                    <Textarea
                      required
                      rows={5}
                      value={articleForm.content}
                      onChange={(e) => setArticleForm({ ...articleForm, content: e.target.value })}
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-brand-ink">
                    <input
                      type="checkbox"
                      checked={articleForm.is_published}
                      onChange={(e) => setArticleForm({ ...articleForm, is_published: e.target.checked })}
                    />
                    <span>{t("admin.publishedLabel")}</span>
                  </label>
                  <Button type="submit" variant="teal" className="w-full" disabled={saveArticleMut.isPending}>
                    {saveArticleMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {t("actions.save")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-3 lg:col-span-7">
              {articles.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-brand-muted">
                    {isId ? "Belum ada artikel karier." : "No career articles yet."}
                  </CardContent>
                </Card>
              ) : (
                articles.map((art) => (
                  <Card key={art.id}>
                    <CardContent className="flex items-start justify-between gap-3 p-4 text-xs">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-brand-navy">{art.title}</span>
                          <Badge variant="outline">{art.category}</Badge>
                          <Badge variant={art.is_published ? "teal" : "warning"}>
                            {art.is_published ? t("admin.publishedLabel") : t("admin.draftLabel")}
                          </Badge>
                        </div>
                        <p className="text-brand-muted">{art.excerpt}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        onClick={() => void deleteArticleMut.mutateAsync(art.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
