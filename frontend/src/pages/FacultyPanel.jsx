
import { useEffect, useState } from "react";
import api from "../services/api";

export default function FacultyPanel() {
  const [questions, setQuestions] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [question, setQuestion] = useState({
    questionText: "",
    options: ["", "", "", ""],
    correctAnswer: "0",
    topic: "",
    difficulty: "easy",
    marks: 1,
  });

  const [exam, setExam] = useState({
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    durationMinutes: 30,
    questionIds: [],
    studentIds: "",
  });

  const loadQuestions = async () => {
    try {
      const response = await api.get("/questions");
      setQuestions(response.data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load questions.");
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const updateOption = (index, value) => {
    const updated = [...question.options];
    updated[index] = value;
    setQuestion({ ...question, options: updated });
  };

  const createQuestion = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      await api.post("/questions", {
        ...question,
        correctAnswer: Number(question.correctAnswer),
        marks: Number(question.marks),
      });

      setMessage("Question created successfully!");
      setQuestion({
        questionText: "",
        options: ["", "", "", ""],
        correctAnswer: "0",
        topic: "",
        difficulty: "easy",
        marks: 1,
      });

      await loadQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Question creation failed.");
    }
  };

  const createExam = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (exam.questionIds.length === 0) {
      setError("Select at least one question.");
      return;
    }

    if (!exam.studentIds.trim()) {
      setError("Enter at least one student ID.");
      return;
    }

    try {
      await api.post("/exams", {
        title: exam.title,
        description: exam.description,
        questions: exam.questionIds,
        assignedTo: exam.studentIds.split(",").map((id) => id.trim()).filter(Boolean),
        startTime: new Date(exam.startTime).toISOString(),
        endTime: new Date(exam.endTime).toISOString(),
        durationMinutes: Number(exam.durationMinutes),
      });

      setMessage("Examination created and assigned successfully!");

      setExam({
        title: "",
        description: "",
        startTime: "",
        endTime: "",
        durationMinutes: 30,
        questionIds: [],
        studentIds: "",
      });
    } catch (err) {
      setError(err.response?.data?.message || "Examination creation failed.");
    }
  };

  const toggleQuestion = (id) => {
    setExam((previous) => ({
      ...previous,
      questionIds: previous.questionIds.includes(id)
        ? previous.questionIds.filter((item) => item !== id)
        : [...previous.questionIds, id],
    }));
  };

  return (
    <div className="exam-section">
      <h2>Faculty Control Panel</h2>
      <p>Create question-bank entries and schedule examinations.</p>

      {message && <div className="message success">{message}</div>}
      {error && <div className="message error">{error}</div>}

      <div className="faculty-form">
        <h3>Create Question</h3>

        <form onSubmit={createQuestion}>
          <input
            required
            placeholder="Enter question"
            value={question.questionText}
            onChange={(e) => setQuestion({ ...question, questionText: e.target.value })}
          />

          {question.options.map((option, index) => (
            <input
              key={index}
              required
              placeholder={`Option ${index + 1}`}
              value={option}
              onChange={(e) => updateOption(index, e.target.value)}
            />
          ))}

          <label>Correct option</label>
          <select
            value={question.correctAnswer}
            onChange={(e) => setQuestion({ ...question, correctAnswer: e.target.value })}
          >
            <option value="0">Option 1</option>
            <option value="1">Option 2</option>
            <option value="2">Option 3</option>
            <option value="3">Option 4</option>
          </select>

          <input
            required
            placeholder="Topic"
            value={question.topic}
            onChange={(e) => setQuestion({ ...question, topic: e.target.value })}
          />

          <select
            value={question.difficulty}
            onChange={(e) => setQuestion({ ...question, difficulty: e.target.value })}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <input
            type="number"
            min="1"
            required
            placeholder="Marks"
            value={question.marks}
            onChange={(e) => setQuestion({ ...question, marks: e.target.value })}
          />

          <button type="submit">Save Question</button>
        </form>
      </div>

      <div className="faculty-form">
        <h3>Create Examination</h3>

        <form onSubmit={createExam}>
          <input
            required
            placeholder="Examination title"
            value={exam.title}
            onChange={(e) => setExam({ ...exam, title: e.target.value })}
          />

          <textarea
            placeholder="Description"
            value={exam.description}
            onChange={(e) => setExam({ ...exam, description: e.target.value })}
          />

          <label>Start date and time</label>
          <input
            type="datetime-local"
            required
            value={exam.startTime}
            onChange={(e) => setExam({ ...exam, startTime: e.target.value })}
          />

          <label>End date and time</label>
          <input
            type="datetime-local"
            required
            value={exam.endTime}
            onChange={(e) => setExam({ ...exam, endTime: e.target.value })}
          />

          <label>Duration (minutes)</label>
          <input
            type="number"
            min="1"
            required
            value={exam.durationMinutes}
            onChange={(e) => setExam({ ...exam, durationMinutes: e.target.value })}
          />

          <h4>Select questions ({exam.questionIds.length} selected)</h4>

          {questions.length === 0 && <p>No questions available. Create questions first.</p>}

          {questions.map((q) => (
            <label key={q._id} className="question-choice">
              <input
                type="checkbox"
                checked={exam.questionIds.includes(q._id)}
                onChange={() => toggleQuestion(q._id)}
              />
              {q.questionText} ({q.marks} marks)
            </label>
          ))}

          <label>Assigned student IDs (comma-separated)</label>
          <textarea
            required
            placeholder="Paste student MongoDB IDs, separated by commas"
            value={exam.studentIds}
            onChange={(e) => setExam({ ...exam, studentIds: e.target.value })}
          />

          <button type="submit">Create Examination</button>
        </form>
      </div>
    </div>
  );
}
