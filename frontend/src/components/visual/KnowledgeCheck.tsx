import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { OSI_QUIZ } from "../../data/osiLesson";
import { Pill } from "../ui";

export default function KnowledgeCheck({
  onComplete,
  savedScore,
  savedTotal,
}: {
  onComplete: (score: number, total: number) => void;
  savedScore?: number | null;
  savedTotal?: number;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const total = OSI_QUIZ.length;
  const question = OSI_QUIZ[index];
  const submittedAnswer = answers[question.id];
  const submitted = submittedAnswer !== undefined;
  const isCorrect = submitted && submittedAnswer === question.correctIndex;
  const answeredCount = Object.keys(answers).length;

  const submitAnswer = () => {
    if (selected === null || submitted) return;
    setAnswers((current) => ({ ...current, [question.id]: selected }));
  };

  const goNext = () => {
    if (!submitted) return;
    if (index < total - 1) {
      setIndex((current) => current + 1);
      setSelected(null);
      return;
    }
    const nextAnswers = answers;
    const score = OSI_QUIZ.reduce(
      (sum, item) =>
        sum + (nextAnswers[item.id] === item.correctIndex ? 1 : 0),
      0,
    );
    setFinalScore(score);
    setFinished(true);
    onComplete(score, total);
  };

  const retry = () => {
    setIndex(0);
    setSelected(null);
    setAnswers({});
    setFinished(false);
    setFinalScore(0);
  };

  if (finished) {
    const percent = Math.round((finalScore / total) * 100);
    const message =
      finalScore >= 8
        ? "Strong understanding of the OSI model."
        : finalScore >= 6
          ? "Good start — review the layers and encapsulation once more."
          : "Revisit the stack and animations, then try again.";
    return (
      <section className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <Pill tone="red">Knowledge check complete</Pill>
            <h2 className="section-title mt-2">Quiz Result</h2>
            <p className="mt-1 text-xs text-muted">{message}</p>
          </div>
          <div className="text-right">
            <div className="cond text-4xl font-bold leading-none text-ink">
              {finalScore}
              <span className="text-xl text-muted">/{total}</span>
            </div>
            <div className="mt-1 text-[11px] text-muted">{percent}% correct</div>
          </div>
        </div>

        <div className="sbar mt-4">
          <i
            className={finalScore >= 8 ? "bg-ok" : finalScore >= 6 ? "bg-amber" : "bg-red"}
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2">
          {OSI_QUIZ.map((item, itemIndex) => {
            const answer = answers[item.id];
            const correct = answer === item.correctIndex;
            return (
              <div
                key={item.id}
                className={`rounded-lg border px-3 py-2 text-[11.5px] ${
                  correct
                    ? "border-ok/35 bg-okdim/25"
                    : "border-red/35 bg-red/[0.05]"
                }`}
              >
                <div className="flex items-start gap-2">
                  {correct ? (
                    <CheckCircle2 size={13} className="mt-0.5 flex-none text-ok" />
                  ) : (
                    <XCircle size={13} className="mt-0.5 flex-none text-red" />
                  )}
                  <div className="min-w-0">
                    <div className="font-medium text-ink-soft">
                      {itemIndex + 1}. {item.question}
                    </div>
                    <div className="mt-0.5 text-muted">
                      Correct answer:{" "}
                      <span className="text-ink">{item.options[item.correctIndex]}</span>
                      {!correct && answer !== undefined ? (
                        <>
                          {" "}
                          · Your answer: <span className="text-red">{item.options[answer]}</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={retry}>
            <RotateCcw size={13} />
            Retry quiz
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Pill tone="red">Knowledge check</Pill>
            <Pill tone="neutral">{question.topic}</Pill>
            {savedScore !== null && savedScore !== undefined ? (
              <Pill tone="ok">
                Previous score {savedScore}/{savedTotal ?? total}
              </Pill>
            ) : null}
          </div>
          <h2 className="section-title">Check your understanding</h2>
          <p className="mt-1 text-xs text-muted">
            Choose one answer, submit it to see immediate feedback and explanations, then continue.
          </p>
        </div>
        <div className="text-right text-[11px] text-muted">
          <div className="mono text-ink">
            Question {index + 1} / {total}
          </div>
          <div>{answeredCount} answered</div>
        </div>
      </div>

      <div className="sbar mt-3">
        <i className="bg-red" style={{ width: `${((index + (submitted ? 1 : 0)) / total) * 100}%` }} />
      </div>

      <div className="mt-4 rounded-xl border border-line bg-bg p-4">
        <h3 className="text-[15px] font-semibold leading-snug text-ink">
          {index + 1}. {question.question}
        </h3>
        <div className="mt-3 grid grid-cols-1 gap-2">
          {question.options.map((option, optionIndex) => {
            const chosen = submitted
              ? submittedAnswer === optionIndex
              : selected === optionIndex;
            const showCorrect = submitted && optionIndex === question.correctIndex;
            const showWrong = submitted && chosen && optionIndex !== question.correctIndex;
            return (
              <button
                key={option}
                type="button"
                disabled={submitted}
                aria-pressed={chosen}
                onClick={() => setSelected(optionIndex)}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-[12.5px] transition ${
                  showCorrect
                    ? "border-ok/60 bg-okdim/40 text-ink"
                    : showWrong
                      ? "border-red/60 bg-red/[0.07] text-ink"
                      : chosen
                        ? "border-red/60 bg-red/[0.05] text-ink"
                        : "border-line bg-panel2/40 text-muted hover:border-red/35 hover:text-ink"
                } ${submitted ? "cursor-default" : "cursor-pointer"}`}
              >
                <span
                  className={`mono mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded border text-[10px] ${
                    showCorrect
                      ? "border-ok bg-ok text-white"
                      : showWrong
                        ? "border-red bg-red text-white"
                        : chosen
                          ? "border-red text-red"
                          : "border-line text-muted"
                  }`}
                >
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <span className="min-w-0 flex-1">{option}</span>
                {showCorrect ? (
                  <CheckCircle2 size={15} className="mt-0.5 flex-none text-ok" />
                ) : showWrong ? (
                  <XCircle size={15} className="mt-0.5 flex-none text-red" />
                ) : null}
              </button>
            );
          })}
        </div>

        {submitted ? (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3 py-2.5 text-[12px] leading-relaxed ${
              isCorrect
                ? "border-ok/45 bg-okdim/35 text-ink-soft"
                : "border-red/45 bg-red/[0.05] text-ink-soft"
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 font-semibold">
              {isCorrect ? (
                <>
                  <CheckCircle2 size={14} className="text-ok" />
                  <span className="text-ok">Correct</span>
                </>
              ) : (
                <>
                  <XCircle size={14} className="text-red" />
                  <span className="text-red">Not quite</span>
                </>
              )}
            </div>
            {isCorrect ? question.correctExplanation : question.incorrectExplanation}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted">
            {submitted
              ? "Answer submitted — continue to the next question."
              : "Select an answer, then submit to check it."}
          </span>
          {!submitted ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={selected === null}
              onClick={submitAnswer}
            >
              Submit answer
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={goNext}>
              {index < total - 1 ? "Next question" : "See results"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
