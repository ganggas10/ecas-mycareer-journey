import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AssessmentProgress } from "@/components/assessment/AssessmentProgress";
import { QuestionCard } from "@/components/assessment/QuestionCard";
import { useAssessmentDetail, useSubmitAssessment } from "@/hooks/useAssessment";
import { assessmentService } from "@/services/assessment.service";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";

export default function AssessmentDetailPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { userId } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, isError, refetch } = useAssessmentDetail(assessmentId);
  const submitMutation = useSubmitAssessment();

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savingAnswer, setSavingAnswer] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [inlineError, setInlineError] = useState("");
  const [initializingAttempt, setInitializingAttempt] = useState(true);

  useEffect(() => {
    let active = true;
    async function initAttempt() {
      if (!userId || !assessmentId || !data || data.questions.length === 0) {
        setInitializingAttempt(false);
        return;
      }
      setInitializingAttempt(true);
      try {
        const { attempt, savedAnswers } = await assessmentService.startOrResumeAttempt(
          userId,
          assessmentId
        );
        if (!active) return;
        setAttemptId(attempt.id);
        setAnswers(savedAnswers);
      } catch {
        if (active) setInlineError(t("status.errorGeneric"));
      } finally {
        if (active) setInitializingAttempt(false);
      }
    }

    if (data) void initAttempt();
    return () => {
      active = false;
    };
  }, [userId, assessmentId, data, t]);

  if (isLoading || initializingAttempt) return <LoadingSpinner />;

  if (isError || !data) {
    return (
      <div className="container py-12">
        <ErrorState message={t("assessment.notFoundError")} onRetry={() => void refetch()} />
      </div>
    );
  }

  const { assessment, questions } = data;
  const title = language === "id" ? assessment.title_id : assessment.title_en;
  const description = language === "id" ? assessment.description_id : assessment.description_en;

  if (questions.length === 0) {
    return (
      <div>
        <PageHeader eyebrow={t("assessment.eyebrow")} title={title} description={description} />
        <div className="container py-10">
          <EmptyState
            title={t("assessment.noQuestionsTitle")}
            description={t("assessment.noQuestionsDesc")}
            action={
              <Button variant="outline" asChild>
                <Link to="/dashboard/assessment">{t("assessment.backToList")}</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;

  async function handleSelectOption(optionId: string) {
    if (!attemptId) return;
    setInlineError("");
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optionId }));
    setSavingAnswer(true);
    setSavedNotice(false);
    try {
      await assessmentService.saveAnswer(attemptId, currentQuestion.id, optionId);
      setSavedNotice(true);
    } catch {
      setInlineError(t("status.errorGeneric"));
    } finally {
      setSavingAnswer(false);
    }
  }

  function handleNext() {
    if (currentQuestion.is_required && !answers[currentQuestion.id]) {
      setInlineError(t("assessment.requiredAnswerError"));
      return;
    }
    setInlineError("");
    setSavedNotice(false);
    setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
  }

  async function handleSubmit() {
    if (!userId || !attemptId) return;
    if (currentQuestion.is_required && !answers[currentQuestion.id]) {
      setInlineError(t("assessment.requiredAnswerError"));
      return;
    }
    setInlineError("");
    try {
      await submitMutation.mutateAsync({
        userId,
        attemptId,
        assessment,
        questions,
        answers,
      });
      navigate(`/dashboard/assessment/result/${attemptId}`, { replace: true });
    } catch {
      setInlineError(t("status.errorGeneric"));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={t(`assessment.categories.${assessment.category}`)}
        title={title}
        description={description}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/dashboard/assessment">
              <ArrowLeft className="h-4 w-4" />
              {t("assessment.backToList")}
            </Link>
          </Button>
        }
      />

      <div className="container max-w-3xl py-8">
        <Card className="shadow-card">
          <CardContent className="space-y-6 p-6 sm:p-8">
            <AssessmentProgress
              currentIndex={currentIndex}
              totalQuestions={questions.length}
              answeredCount={answeredCount}
            />

            {inlineError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{inlineError}</span>
              </div>
            )}

            <QuestionCard
              question={currentQuestion}
              selectedOptionId={answers[currentQuestion.id]}
              onSelect={(optId) => void handleSelectOption(optId)}
              disabled={submitMutation.isPending}
            />

            <div className="flex min-h-[20px] items-center justify-end text-xs text-brand-muted">
              {savingAnswer && (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t("assessment.savingAnswer")}
                </span>
              )}
              {!savingAnswer && savedNotice && (
                <span className="inline-flex items-center gap-1 text-brand-teal">
                  <Check className="h-3.5 w-3.5" />
                  {t("assessment.savedAnswer")}
                </span>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-5">
              <Button
                type="button"
                variant="outline"
                disabled={currentIndex === 0 || submitMutation.isPending}
                onClick={() => {
                  setInlineError("");
                  setCurrentIndex((i) => Math.max(0, i - 1));
                }}
              >
                <ArrowLeft className="h-4 w-4" />
                {t("actions.back")}
              </Button>

              {currentIndex < questions.length - 1 ? (
                <Button type="button" variant="navy" onClick={handleNext}>
                  {t("actions.next")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="teal"
                  disabled={submitMutation.isPending}
                  onClick={() => void handleSubmit()}
                >
                  {submitMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitMutation.isPending
                    ? t("assessment.submitting")
                    : t("assessment.submitButton")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
