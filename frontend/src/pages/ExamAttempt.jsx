import { useEffect, useState, useRef } from "react";
import api from "../services/api";

export default function ExamAttempt({ exam, onBack }) {
  const [attempt, setAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const autoSubmitTriggered = useRef(false);
  // Start the examination through the backend
  useEffect(() => {
    const start = async () => {
      try {
        const response = await api.post(`/attempts/${exam._id}/start`);
        const data = response.data;

        const attemptId =
          data.attemptId || data.attempt?._id;

        const examQuestions =
          data.questions || data.attempt?.questions || [];

        if (!attemptId || !examQuestions.length) {
          throw new Error("The server did not return the examination details.");
        }

        setAttempt({ _id: attemptId });
        setQuestions(examQuestions);

        const duration = data.durationMinutes || exam.durationMinutes;

        const startedAt = new Date(data.startedAt).getTime();

        const durationDeadline = startedAt + duration * 60 * 1000;
        const examDeadline = new Date(exam.endTime).getTime();

        const actualDeadline = Math.min(durationDeadline, examDeadline);

        const remainingSeconds = Math.max(0,
        Math.floor((actualDeadline - Date.now()) / 1000)
        );

setTimeLeft(remainingSeconds);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "Unable to start examination."
        );
      } finally {
        setLoading(false);
      }
    };

    start();
  }, [exam]);

  // Countdown timer
  useEffect(() => {
    if (!attempt || result || submitting || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [attempt, result, submitting, timeLeft]);

  // Automatically submit when time runs out
  useEffect(() => {
  if (
    attempt &&
    timeLeft === 0 &&
    !result &&
    !submitting &&
    !autoSubmitTriggered.current
  ) {
    autoSubmitTriggered.current = true;
    handleSubmit();
  }
}, [timeLeft, attempt, result, submitting]);

  const selectAnswer = (questionId, optionIndex) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionIndex,
    }));
  };

  const handleSubmit = async () => {
    if (!attempt || submitting || result) return;

    setSubmitting(true);
    setError("");

    try {
      const formattedAnswers = Object.entries(answers).map(
        ([questionId, selectedOption]) => ({
          questionId,
          selectedOption,
        })
      );

      const response = await api.post(
        `/attempts/${attempt._id}/submit`,
        { answers: formattedAnswers }
      );

      setResult(response.data.result);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit your examination."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  if (loading) {
    return <div className="exam-loading">Preparing your examination...</div>;
  }

  if (error && !questions.length) {
    return (
      <div className="exam-loading">
        <div className="message error">{error}</div>
        <button className="exam-back-button" onClick={onBack}>
          Back to dashboard
        </button>
      </div>
    );
  }

  if (result) {
    const score = result.score ?? result.attempt?.score ?? 0;
    const totalMarks =
      result.totalMarks ?? result.attempt?.totalMarks ?? exam.totalMarks;

    return (
      <div className="exam-result-page">
        <div className="result-card">
          <div className="result-check">✓</div>
          <span className="form-tag">EXAMINATION SUBMITTED</span>
          <h1>Well done!</h1>
          <p>Your answers have been submitted successfully.</p>

          <div className="result-score">
            <strong>{score}</strong>
            <span>/ {totalMarks} marks</span>
          </div>

          <p className="result-note">
            Your examination has been evaluated by the server.
          </p>

          <button className="auth-button" onClick={onBack}>
            Return to dashboard <span>→</span>
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const currentQuestionId =
    currentQuestion?._id || currentQuestion?.id;

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="exam-workspace">
      <header className="exam-header">
        <div className="exam-header-brand">
          <div className="brand-icon">E</div>
          <span>Exam<span className="brand-light">Flow</span></span>
        </div>

        <div className="exam-header-title">
          <strong>{exam.title}</strong>
          <span>Examination in progress</span>
        </div>

        <div className={`exam-timer ${timeLeft < 300 ? "timer-warning" : ""}`}>
          <span>◷</span>
          {formatTime(timeLeft)}
        </div>
      </header>

      <main className="exam-body">
        <div className="exam-progress-row">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span>{answeredCount} answered</span>
        </div>

        <div className="exam-progress-track">
          <div
            className="exam-progress-fill"
            style={{
              width: `${((currentIndex + 1) / questions.length) * 100}%`,
            }}
          />
        </div>

        <div className="question-layout">
          <section className="question-panel">
            <div className="question-label">
              QUESTION {String(currentIndex + 1).padStart(2, "0")}
            </div>

            <h2>{currentQuestion?.questionText}</h2>

            <p className="question-instruction">
              Select one correct answer.
            </p>

            <div className="options-list">
              {currentQuestion?.options?.map((option, index) => (
                <button
                  type="button"
                  key={index}
                  className={`option-button ${
                    answers[currentQuestionId] === index ? "selected" : ""
                  }`}
                  onClick={() => selectAnswer(currentQuestionId, index)}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>
                  <span>
                     {typeof option === "object" ? option.optionText : option}
                  </span>
                  {answers[currentQuestionId] === index && (
                    <span className="option-selected">✓</span>
                  )}
                </button>
              ))}
            </div>

            {error && <div className="message error">{error}</div>}

            <div className="question-navigation">
              <button
                className="question-nav-secondary"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => i - 1)}
              >
                ← Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  className="question-nav-primary"
                  onClick={() => setCurrentIndex((i) => i + 1)}
                >
                  Next question →
                </button>
              ) : (
                <button
                  className="question-nav-primary"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit examination"}
                </button>
              )}
            </div>
          </section>

          <aside className="question-sidebar">
            <h3>Question overview</h3>
            <p>Choose a question to navigate.</p>

            <div className="question-number-grid">
              {questions.map((question, index) => {
                const id = question._id || question.id;

                return (
                  <button
                    key={id}
                    className={[
                      "question-number",
                      currentIndex === index ? "current" : "",
                      answers[id] !== undefined ? "answered" : "",
                    ].join(" ")}
                    onClick={() => setCurrentIndex(index)}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>

            <div className="question-legend">
              <span><i className="legend-current" /> Current</span>
              <span><i className="legend-answered" /> Answered</span>
              <span><i className="legend-unanswered" /> Unanswered</span>
            </div>

            <div className="answer-summary">
              <strong>{answeredCount}/{questions.length}</strong>
              <span>Questions answered</span>
            </div>

            <button
              className="submit-sidebar-button"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit exam"}
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}