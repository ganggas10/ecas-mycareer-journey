import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CheckCircle2, HelpCircle, Loader2, Trophy } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { platformCmsService, type QuizWithQuestions } from "@/services/platform-cms.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function CourseQuizRunner({ courseId }: { courseId: string }) {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId } = useAuth();
  const qc = useQueryClient();

  const { data: quizzes = [] } = useQuery({
    queryKey: ["course-quizzes", courseId],
    queryFn: () => platformCmsService.listCourseQuizzes(courseId),
  });

  const { data: attempts = [] } = useQuery({
    queryKey: ["my-quiz-attempts", userId, courseId],
    queryFn: () =>
      platformCmsService.listMyQuizAttempts(
        userId!,
        quizzes.map((q) => q.id),
      ),
    enabled: Boolean(userId && quizzes.length > 0),
  });

  const [activeQuiz, setActiveQuiz] = useState<QuizWithQuestions | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lastResult, setLastResult] = useState<{ score: number; passed: boolean } | null>(null);

  const submitMut = useMutation({
    mutationFn: () => platformCmsService.submitQuizAttempt(userId!, activeQuiz!, answers),
    onSuccess: (res) => {
      setLastResult({ score: Number(res.score), passed: res.passed });
      qc.invalidateQueries({ queryKey: ["my-quiz-attempts", userId, courseId] });
      qc.invalidateQueries({ queryKey: ["xp-center"] });
    },
  });

  if (quizzes.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <HelpCircle className="h-5 w-5 text-brand-teal" />
          {isId ? "Kuis Evaluasi Kursus" : "Course Quizzes"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {quizzes.map((quiz) => {
          const myAttempts = attempts.filter((a) => a.quiz_id === quiz.id);
          const bestAttempt = myAttempts.reduce(
            (best, cur) => (Number(cur.score) > Number(best?.score ?? -1) ? cur : best),
            null as (typeof myAttempts)[number] | null,
          );
          const isTaking = activeQuiz?.id === quiz.id;

          return (
            <div key={quiz.id} className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-brand-navy">
                    {isId ? quiz.title_id : quiz.title_en}
                  </p>
                  <p className="text-xs text-brand-muted">
                    {quiz.questions.length} {isId ? "soal" : "questions"} ·{" "}
                    {isId ? "Nilai lulus" : "Passing"}: {quiz.passing_score}% · +{quiz.xp_reward} XP
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {bestAttempt && (
                    <Badge variant={bestAttempt.passed ? "teal" : "warning"}>
                      {bestAttempt.passed
                        ? `${isId ? "Lulus" : "Passed"} (${bestAttempt.score}%)`
                        : `${bestAttempt.score}%`}
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    variant={isTaking ? "outline" : "teal"}
                    disabled={quiz.questions.length === 0}
                    onClick={() => {
                      if (isTaking) {
                        setActiveQuiz(null);
                      } else {
                        setActiveQuiz(quiz);
                        setAnswers({});
                        setLastResult(null);
                      }
                    }}
                  >
                    {isTaking
                      ? isId
                        ? "Tutup"
                        : "Close"
                      : isId
                        ? "Mulai Kuis"
                        : "Take Quiz"}
                  </Button>
                </div>
              </div>

              {isTaking && (
                <div className="space-y-4 border-t border-border pt-4">
                  {lastResult && (
                    <div
                      className={`flex items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${
                        lastResult.passed
                          ? "border-teal-200 bg-teal-50 text-teal-800"
                          : "border-amber-200 bg-amber-50 text-amber-900"
                      }`}
                    >
                      {lastResult.passed ? (
                        <Trophy className="h-4 w-4 text-brand-teal" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      <span>
                        {isId
                          ? `Skor Anda: ${lastResult.score}% (${lastResult.passed ? "Lulus! XP tercatat." : "Belum lulus, silakan coba lagi."})`
                          : `Your score: ${lastResult.score}% (${lastResult.passed ? "Passed! XP awarded." : "Not passed yet, try again."})`}
                      </span>
                    </div>
                  )}

                  {quiz.questions.map((q, idx) => (
                    <div key={q.id} className="space-y-2 text-sm">
                      <p className="font-semibold text-brand-ink">
                        {idx + 1}. {isId ? q.question_id : q.question_en}
                      </p>
                      <div className="space-y-1.5">
                        {q.parsedOptions.map((opt) => (
                          <label
                            key={opt.key}
                            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-muted"
                          >
                            <input
                              type="radio"
                              name={`quiz-q-${q.id}`}
                              checked={answers[q.id] === opt.key}
                              onChange={() => setAnswers({ ...answers, [q.id]: opt.key })}
                            />
                            <span>
                              <strong>{opt.key}.</strong> {isId ? opt.text_id : opt.text_en}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <Button
                    type="button"
                    variant="teal"
                    disabled={submitMut.isPending}
                    onClick={() => void submitMut.mutateAsync()}
                  >
                    {submitMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                    {isId ? "Kirim Jawaban Kuis" : "Submit Quiz"}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
