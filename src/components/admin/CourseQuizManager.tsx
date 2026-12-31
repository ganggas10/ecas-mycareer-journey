import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { HelpCircle, Loader2, Plus, Trash2 } from "lucide-react";
import { platformCmsService } from "@/services/platform-cms.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CourseQuizManager({ courseId }: { courseId: string }) {
  const { i18n } = useTranslation();
  const isId = i18n.language === "id";
  const qc = useQueryClient();

  const { data: quizzes = [] } = useQuery({
    queryKey: ["course-quizzes", courseId],
    queryFn: () => platformCmsService.listCourseQuizzes(courseId),
  });

  const [quizTitle, setQuizTitle] = useState("");
  const [passingScore, setPassingScore] = useState(70);
  const [questionDraft, setQuestionDraft] = useState({
    quizId: "",
    question: "",
    optA: "",
    optB: "",
    optC: "",
    correct: "A",
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: ["course-quizzes", courseId] });

  const createQuizMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveCourseQuiz({
        course_id: courseId,
        title_id: quizTitle,
        title_en: quizTitle,
        description_id: "",
        description_en: "",
        passing_score: passingScore,
        xp_reward: 50,
        is_published: true,
      }),
    onSuccess: () => {
      setQuizTitle("");
      invalidate();
    },
  });

  const deleteQuizMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteCourseQuiz(id),
    onSuccess: invalidate,
  });

  const addQuestionMut = useMutation({
    mutationFn: (quizId: string) => {
      const targetQuiz = quizzes.find((q) => q.id === quizId);
      const opts = [
        { key: "A", text_id: questionDraft.optA, text_en: questionDraft.optA },
        { key: "B", text_id: questionDraft.optB, text_en: questionDraft.optB },
        ...(questionDraft.optC.trim()
          ? [{ key: "C", text_id: questionDraft.optC, text_en: questionDraft.optC }]
          : []),
      ];
      return platformCmsService.addQuizQuestion({
        quiz_id: quizId,
        question_id: questionDraft.question,
        question_en: questionDraft.question,
        options: opts,
        correct_option_key: questionDraft.correct,
        display_order: (targetQuiz?.questions.length ?? 0) + 1,
      });
    },
    onSuccess: () => {
      setQuestionDraft({ quizId: "", question: "", optA: "", optB: "", optC: "", correct: "A" });
      invalidate();
    },
  });

  const deleteQuestionMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteQuizQuestion(id),
    onSuccess: invalidate,
  });

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-teal">
        <HelpCircle className="h-3.5 w-3.5" />
        {isId ? "Kuis Kursus" : "Course Quizzes"} ({quizzes.length})
      </p>

      {quizzes.map((quiz) => (
        <div key={quiz.id} className="space-y-2 rounded-xl border border-border bg-brand-surface p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-brand-navy">{isId ? quiz.title_id : quiz.title_en}</span>
              <Badge variant="outline">Min {quiz.passing_score}%</Badge>
              <Badge variant="teal">+{quiz.xp_reward} XP</Badge>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-red-600"
              onClick={() => void deleteQuizMut.mutateAsync(quiz.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          {quiz.questions.map((q, idx) => (
            <div key={q.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-2.5 py-1.5">
              <span>
                {idx + 1}. {isId ? q.question_id : q.question_en} (Kunci: <strong>{q.correct_option_key}</strong>)
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="text-red-600"
                onClick={() => void deleteQuestionMut.mutateAsync(q.id)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}

          {/* Add Question Inline */}
          <div className="grid gap-2 pt-1 sm:grid-cols-6">
            <Input
              className="sm:col-span-2"
              placeholder={isId ? "Pertanyaan kuis..." : "Quiz question..."}
              value={questionDraft.quizId === quiz.id ? questionDraft.question : ""}
              onChange={(e) =>
                setQuestionDraft({
                  ...(questionDraft.quizId === quiz.id
                    ? questionDraft
                    : { quizId: quiz.id, question: "", optA: "", optB: "", optC: "", correct: "A" }),
                  quizId: quiz.id,
                  question: e.target.value,
                })
              }
            />
            <Input
              placeholder="Opsi A"
              value={questionDraft.quizId === quiz.id ? questionDraft.optA : ""}
              onChange={(e) =>
                setQuestionDraft({ ...questionDraft, quizId: quiz.id, optA: e.target.value })
              }
            />
            <Input
              placeholder="Opsi B"
              value={questionDraft.quizId === quiz.id ? questionDraft.optB : ""}
              onChange={(e) =>
                setQuestionDraft({ ...questionDraft, quizId: quiz.id, optB: e.target.value })
              }
            />
            <select
              value={questionDraft.quizId === quiz.id ? questionDraft.correct : "A"}
              onChange={(e) =>
                setQuestionDraft({ ...questionDraft, quizId: quiz.id, correct: e.target.value })
              }
              className="h-10 rounded-lg border border-input bg-white px-2 text-xs"
            >
              <option value="A">Benar: A</option>
              <option value="B">Benar: B</option>
              <option value="C">Benar: C</option>
            </select>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={addQuestionMut.isPending}
              onClick={() => {
                if (!questionDraft.question.trim() || !questionDraft.optA.trim() || !questionDraft.optB.trim()) return;
                void addQuestionMut.mutateAsync(quiz.id);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Soal
            </Button>
          </div>
        </div>
      ))}

      {/* Add New Quiz */}
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          placeholder={isId ? "Judul kuis baru..." : "New quiz title..."}
          value={quizTitle}
          onChange={(e) => setQuizTitle(e.target.value)}
        />
        <Input
          type="number"
          min={1}
          max={100}
          className="w-24"
          value={passingScore}
          onChange={(e) => setPassingScore(Number(e.target.value))}
        />
        <Button
          type="button"
          size="sm"
          variant="teal"
          disabled={createQuizMut.isPending || !quizTitle.trim()}
          onClick={() => void createQuizMut.mutateAsync()}
        >
          {createQuizMut.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          {isId ? "Tambah Kuis" : "Add Quiz"}
        </Button>
      </div>
    </div>
  );
}
