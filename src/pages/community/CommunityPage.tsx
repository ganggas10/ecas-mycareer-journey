import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { parseStringList, platformCmsService } from "@/services/platform-cms.service";
import { chatService } from "@/services/chat.service";

export default function CommunityPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isId = i18n.language === "id";
  const { userId, profile, email } = useAuth();
  const qc = useQueryClient();
  const [openingMentorChatId, setOpeningMentorChatId] = useState<string | null>(null);

  const memberName = profile?.full_name || email?.split("@")[0] || "Member";
  const rules = t("community.rules", { returnObjects: true }) as string[];

  const [tab, setTab] = useState<"communities" | "mentors" | "guidelines">("communities");
  const [selectedCommunityId, setSelectedCommunityId] = useState<string>("");
  const [postForm, setPostForm] = useState({ title: "", content: "" });
  const [commentByPost, setCommentByPost] = useState<Record<string, string>>({});

  const { data: communities = [], isLoading: commLoading } = useQuery({
    queryKey: ["user-communities", userId],
    queryFn: () => platformCmsService.listCommunities(userId ?? undefined),
  });

  const activeCommunityId = selectedCommunityId || communities[0]?.id || "";
  const activeCommunity = communities.find((c) => c.id === activeCommunityId) ?? null;

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ["community-posts", activeCommunityId],
    queryFn: () => platformCmsService.listCommunityPosts(activeCommunityId || undefined),
    enabled: Boolean(activeCommunityId),
  });

  const { data: mentors = [], isLoading: mentorsLoading } = useQuery({
    queryKey: ["verified-mentors"],
    queryFn: () => platformCmsService.listMentors(),
  });

  const joinMut = useMutation({
    mutationFn: (vars: { communityId: string; isJoined: boolean }) =>
      platformCmsService.toggleJoinCommunity(userId!, vars.communityId, vars.isJoined),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["user-communities", userId] }),
  });

  const createPostMut = useMutation({
    mutationFn: () =>
      platformCmsService.createCommunityPost(
        userId!,
        activeCommunityId,
        postForm.title,
        postForm.content,
      ),
    onSuccess: () => {
      setPostForm({ title: "", content: "" });
      qc.invalidateQueries({ queryKey: ["community-posts", activeCommunityId] });
    },
  });

  const createCommentMut = useMutation({
    mutationFn: (vars: { postId: string; content: string }) =>
      platformCmsService.createCommunityComment(userId!, vars.postId, vars.content),
    onSuccess: (_, vars) => {
      setCommentByPost((prev) => ({ ...prev, [vars.postId]: "" }));
      qc.invalidateQueries({ queryKey: ["community-posts", activeCommunityId] });
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow={t("community.eyebrow")}
        title={t("community.title")}
        description={t("community.subtitle")}
      />

      <div className="container space-y-6 py-8">
        {/* Member Identity Strip */}
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3.5">
              <ProfileAvatar src={profile?.avatar_url} name={memberName} size="md" ring />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-brand-ink">{memberName}</p>
                <p className="truncate text-xs text-brand-muted">
                  {profile?.occupation || t("community.eyebrow")}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={tab === "communities" ? "navy" : "outline"}
                onClick={() => setTab("communities")}
              >
                <Users className="h-4 w-4" />
                {isId ? "Komunitas & Diskusi" : "Communities"} ({communities.length})
              </Button>
              <Button
                size="sm"
                variant={tab === "mentors" ? "navy" : "outline"}
                onClick={() => setTab("mentors")}
              >
                <UserCheck className="h-4 w-4" />
                {isId ? "Direktori Mentor" : "Mentors"} ({mentors.length})
              </Button>
              <Button
                size="sm"
                variant={tab === "guidelines" ? "navy" : "outline"}
                onClick={() => setTab("guidelines")}
              >
                <ShieldCheck className="h-4 w-4" />
                {isId ? "Pedoman" : "Guidelines"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* TAB 1: COMMUNITIES & LIVE DISCUSSIONS */}
        {tab === "communities" && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Communities List */}
            <div className="space-y-3 lg:col-span-4">
              {commLoading ? (
                <LoadingSpinner />
              ) : (
                communities.map((c) => {
                  const selected = c.id === activeCommunityId;
                  return (
                    <Card
                      key={c.id}
                      className={selected ? "border-brand-teal ring-1 ring-brand-teal/40" : ""}
                    >
                      <CardContent className="space-y-2.5 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedCommunityId(c.id)}
                            className="text-left"
                          >
                            <h3 className="text-sm font-bold text-brand-navy hover:text-brand-teal">
                              {c.name}
                            </h3>
                            <p className="text-[11px] text-brand-muted">
                              {c.member_count} {isId ? "anggota" : "members"} · {c.category}
                            </p>
                          </button>
                          <Button
                            size="sm"
                            variant={c.is_joined ? "outline" : "teal"}
                            disabled={joinMut.isPending}
                            onClick={() =>
                              void joinMut.mutateAsync({
                                communityId: c.id,
                                isJoined: c.is_joined,
                              })
                            }
                          >
                            {c.is_joined
                              ? isId
                                ? "Tergabung"
                                : "Joined"
                              : isId
                                ? "Gabung"
                                : "Join"}
                          </Button>
                        </div>
                        <p className="text-xs text-brand-muted">{c.description}</p>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>

            {/* Discussions Stream */}
            <div className="space-y-4 lg:col-span-8">
              {activeCommunity && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <MessageSquare className="h-4 w-4 text-brand-teal" />
                      {activeCommunity.name}
                    </CardTitle>
                    <CardDescription>{activeCommunity.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {activeCommunity.is_joined ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (postForm.title.trim().length < 3 || postForm.content.trim().length < 5)
                            return;
                          void createPostMut.mutateAsync();
                        }}
                        className="space-y-3"
                      >
                        <Input
                          required
                          minLength={3}
                          placeholder={isId ? "Judul topik diskusi..." : "Discussion topic title..."}
                          value={postForm.title}
                          onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
                        />
                        <Textarea
                          required
                          minLength={5}
                          rows={3}
                          placeholder={
                            isId
                              ? "Bagikan pertanyaan, progres proyek, atau pengalaman belajar Anda..."
                              : "Share a question, project update, or learning insight..."
                          }
                          value={postForm.content}
                          onChange={(e) => setPostForm({ ...postForm, content: e.target.value })}
                        />
                        <Button type="submit" size="sm" variant="teal" disabled={createPostMut.isPending}>
                          {createPostMut.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                          {isId ? "Kirim Diskusi" : "Post Discussion"}
                        </Button>
                      </form>
                    ) : (
                      <p className="text-xs text-brand-muted">
                        {isId
                          ? "Klik tombol Gabung pada komunitas ini untuk membuat diskusi dan berkomentar."
                          : "Join this community to start discussions and leave comments."}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              {postsLoading ? (
                <LoadingSpinner />
              ) : posts.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-brand-muted">
                    {isId
                      ? "Belum ada diskusi di komunitas ini. Mulai topik pertama Anda!"
                      : "No discussions here yet. Start the first topic!"}
                  </CardContent>
                </Card>
              ) : (
                posts.map((post) => (
                  <Card key={post.id}>
                    <CardContent className="space-y-3 p-5">
                      <div className="flex items-center gap-2.5">
                        <ProfileAvatar src={post.author_avatar} name={post.author_name} size="sm" />
                        <div>
                          <p className="text-sm font-bold text-brand-navy">{post.title}</p>
                          <p className="text-[11px] text-brand-muted">
                            {post.author_name} · {new Date(post.created_at).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-brand-ink">
                        {post.content}
                      </p>

                      {/* Comments */}
                      <div className="space-y-2 border-t border-border pt-3">
                        {post.comments.map((c) => (
                          <div key={c.id} className="rounded-lg bg-brand-surface px-3 py-2 text-xs">
                            <span className="font-semibold text-brand-navy">{c.author_name}: </span>
                            <span className="text-brand-ink">{c.content}</span>
                          </div>
                        ))}
                        {activeCommunity?.is_joined && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const text = (commentByPost[post.id] ?? "").trim();
                              if (text.length < 2) return;
                              void createCommentMut.mutateAsync({ postId: post.id, content: text });
                            }}
                            className="flex gap-2 pt-1"
                          >
                            <Input
                              value={commentByPost[post.id] ?? ""}
                              onChange={(e) =>
                                setCommentByPost((prev) => ({ ...prev, [post.id]: e.target.value }))
                              }
                              placeholder={isId ? "Tulis komentar..." : "Write a comment..."}
                            />
                            <Button
                              type="submit"
                              size="sm"
                              variant="outline"
                              disabled={createCommentMut.isPending}
                            >
                              <Send className="h-3.5 w-3.5" />
                            </Button>
                          </form>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: VERIFIED MENTORS DIRECTORY */}
        {tab === "mentors" && (
          <div className="grid gap-4 md:grid-cols-2">
            {mentorsLoading ? (
              <LoadingSpinner />
            ) : mentors.length === 0 ? (
              <Card className="md:col-span-2">
                <CardContent className="py-10 text-center text-sm text-brand-muted">
                  {isId ? "Belum ada mentor terverifikasi tersedia." : "No verified mentors yet."}
                </CardContent>
              </Card>
            ) : (
              mentors.map((mentor) => (
                <Card key={mentor.id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-brand-navy">{mentor.full_name}</h3>
                        <p className="text-xs text-brand-muted">
                          {mentor.title} {mentor.company ? `· ${mentor.company}` : ""}
                        </p>
                      </div>
                      <Badge variant="teal">Verified Mentor</Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-brand-ink">{mentor.bio}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {parseStringList(mentor.expertise).map((exp) => (
                        <Badge key={exp} variant="outline">
                          {exp}
                        </Badge>
                      ))}
                    </div>
                    {mentor.session_info && (
                      <p className="rounded-lg border border-brand-teal/20 bg-brand-teal/5 px-3 py-2 text-xs text-brand-navy">
                        {mentor.session_info}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        variant="navy"
                        disabled={openingMentorChatId === mentor.id}
                        onClick={async () => {
                          setOpeningMentorChatId(mentor.id);
                          try {
                            const threadId = await chatService.openMentoringChat(mentor.id);
                            navigate(`/dashboard/messages?thread=${encodeURIComponent(threadId)}`);
                          } finally {
                            setOpeningMentorChatId(null);
                          }
                        }}
                      >
                        {openingMentorChatId === mentor.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5" />
                        )}
                        {t("chat.chatMentorButton")}
                      </Button>

                      {mentor.contact_url && (
                        <Button size="sm" variant="outline" asChild>
                          <a href={mentor.contact_url} target="_blank" rel="noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" />
                            {isId ? "Info Sesi / Profil Mentor" : "Mentor Session Link"}
                          </a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: COMMUNITY GUIDELINES */}
        {tab === "guidelines" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-brand-navy" />
                {t("community.rulesTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-sm text-brand-ink">
                {rules.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
