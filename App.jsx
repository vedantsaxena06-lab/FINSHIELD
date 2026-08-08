import { useState } from "react";

export default function KnowledgeGate({ knowledgeGate, sessionId, onQuizGraded }) {
  const { lessonTitle, lesson, quiz } = knowledgeGate;
  const [answers, setAnswers] = useState(Array(quiz.length).fill(null));
  const [activeQuestion, setActiveQuestion] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [graded, setGraded] = useState(null);
  const [error, setError] = useState("");

  const allAnswered = answers.every((a) => a !== null);
  const progressPct = Math.round(((activeQuestion + (graded ? 1 : 0)) / quiz.length) * 100);

  function selectOption(qIndex, optIndex) {
    if (graded) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[qIndex] = optIndex;
      return next;
    });
  }

  async function handleSubmitQuiz() {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, quiz, answers })
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Could not grade the quiz.");
      }
      const data = await res.json();
      setGraded(data);
      onQuizGraded(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-seam bg-hull/70 backdrop-blur p-6 md:p-7">
      <p className="font-mono text-[11px] tracking-widest text-mist uppercase mb-2">Knowledge gate</p>

      <div className="mb-6">
        <h3 className="font-display text-lg font-semibold text-chalk mb-2">{lessonTitle}</h3>
        <p className="text-sm text-mist leading-relaxed">{lesson}</p>
      </div>

      <div className="h-px bg-seam mb-6" />

      <div className="flex items-center justify-between mb-4">
        <h4 className="font-display text-sm font-semibold text-chalk">Quick check — 3 questions</h4>
        <span className="text-[11px] font-mono text-mist">
          {graded ? "Complete" : `${answers.filter((a) => a !== null).length}/${quiz.length} answered`}
        </span>
      </div>

      <div className="w-full h-1.5 rounded-full bg-plate overflow-hidden mb-6">
        <div
          className="h-full bg-signal transition-all duration-500"
          style={{ width: `${Math.max(6, progressPct)}%` }}
        />
      </div>

      <div className="space-y-6">
        {quiz.map((q, qIndex) => (
          <QuizQuestion
            key={qIndex}
            index={qIndex}
            question={q}
            selected={answers[qIndex]}
            onSelect={(optIndex) => {
              selectOption(qIndex, optIndex);
              setActiveQuestion(Math.min(qIndex + 1, quiz.length - 1));
            }}
            graded={graded ? graded.results[qIndex] : null}
          />
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-alert font-medium">{error}</p>}

      {!graded ? (
        <button
          onClick={handleSubmitQuiz}
          disabled={!allAnswered || submitting}
          className="mt-6 w-full sm:w-auto rounded-xl bg-signal text-abyss font-display font-semibold text-sm px-5 py-2.5 transition-all hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {submitting ? "Grading…" : "Submit answers"}
        </button>
      ) : (
        <div className="mt-6 rounded-xl border border-seam bg-plate/50 px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-chalk font-medium">
            Score: {graded.correctCount}/{graded.total} ({graded.scorePercent}%)
          </span>
          <span className="text-[11px] font-mono text-mist">Risk verdict is shown regardless of score →</span>
        </div>
      )}
    </div>
  );
}

function QuizQuestion({ index, question, selected, onSelect, graded }) {
  return (
    <div>
      <p className="text-sm font-medium text-chalk mb-3">
        <span className="text-signal font-mono mr-1.5">{index + 1}.</span>
        {question.question}
      </p>
      <div className="grid gap-2">
        {question.options.map((opt, optIndex) => {
          const isSelected = selected === optIndex;
          const isCorrectOption = graded && optIndex === graded.correctIndex;
          const isWrongSelected = graded && isSelected && !graded.isCorrect;

          let stateClasses = "border-seam hover:border-signal/50 text-mist";
          if (!graded && isSelected) stateClasses = "border-signal bg-signal/10 text-chalk";
          if (graded && isCorrectOption) stateClasses = "border-safe bg-safe/10 text-chalk";
          if (isWrongSelected) stateClasses = "border-alert bg-alert/10 text-chalk";

          return (
            <button
              key={optIndex}
              type="button"
              disabled={Boolean(graded)}
              onClick={() => onSelect(optIndex)}
              className={`text-left text-sm rounded-lg border px-3.5 py-2.5 transition-colors disabled:cursor-default ${stateClasses}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {graded && (
        <p className="mt-2 text-[12px] text-mist italic leading-relaxed pl-1">{graded.explanation}</p>
      )}
    </div>
  );
}
