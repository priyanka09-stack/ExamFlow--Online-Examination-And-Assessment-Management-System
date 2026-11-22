import { useEffect, useState } from "react";
import api from "../services/api";
import ExamAttempt from "./ExamAttempt";
import FacultyPanel from "./FacultyPanel";
import socket from "../socket";
export default function Dashboard({ user, onLogout }) {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeExam, setActiveExam] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard");

  // Results and analytics states
  const [selectedExamId, setSelectedExamId] = useState("");
  const [myResults, setMyResults] = useState([]);
  const [examResults, setExamResults] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [resultsError, setResultsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
  const token = localStorage.getItem("accessToken");

  socket.auth = { token };
  socket.connect();

  socket.on("connect", () => {
    console.log("Socket connected:", socket.id);
  });

  socket.on("connect_error", (error) => {
    console.log("Socket error:", error.message);
  });

  return () => {
    socket.disconnect();
    socket.off("connect");
    socket.off("connect_error");
  };
}, []);

  const role = user?.role || "student";
  const roleName = role.charAt(0).toUpperCase() + role.slice(1);

  const isFaculty = role === "faculty" || role === "admin";

  const effectiveExamId = selectedExamId || exams[0]?._id || "";

// Join the selected exam room and listen for live submissions
useEffect(() => {
  if (!isFaculty || !effectiveExamId) return;

  const joinExamRoom = () => {
    socket.emit("exam:join", effectiveExamId, (response) => {
      if (response?.success) {
        console.log("Exam room joined:", effectiveExamId);
      } else {
        console.error(
          "Could not join exam room:",
          response?.message || "Unknown error"
        );
      }
    });
  };

  const handleSubmission = (data) => {
    console.log("Live exam submission received:", data);

    // Automatically refresh results and analytics
    setRefreshKey((previous) => previous + 1);
  };

  // Join immediately if already connected.
  // Otherwise, join after the socket connects.
  if (socket.connected) {
    joinExamRoom();
  }

  socket.on("connect", joinExamRoom);
  socket.on("exam:submission", handleSubmission);

  return () => {
    socket.off("connect", joinExamRoom);
    socket.off("exam:submission", handleSubmission);
  };
}, [isFaculty, effectiveExamId]);


  // Fetch examinations
  useEffect(() => {
    const fetchExams = async () => {
      try {
        const response = await api.get("/exams");
        setExams(response.data.exams || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Could not load examinations."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchExams();
  }, []);

  // Fetch results and analytics when Results tab opens
  useEffect(() => {
    if (activeTab !== "results") return;

    let cancelled = false;

    const fetchResults = async () => {
      setResultsLoading(true);
      setResultsError("");

      try {
        if (role === "student") {
          const response = await api.get("/results/my-results");

          if (!cancelled) {
            setMyResults(response.data.results || []);
          }
        } else {
          const requests = [
            api.get("/results/analytics"),
            api.get("/results/performance-distribution")
          ];

          if (effectiveExamId) {
            requests.push(
              api.get(`/results/exam/${effectiveExamId}`)
            );
          }

          const responses = await Promise.all(requests);

          if (!cancelled) {
            setAnalytics(responses[0].data.analytics || []);
            setDistribution(responses[1].data.distribution || []);
            setExamResults(
              responses[2]?.data.results || []
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setResultsError(
            err.response?.data?.message ||
            "Could not load results. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setResultsLoading(false);
        }
      }
    };

    fetchResults();

    return () => {
      cancelled = true;
    };
  }, [activeTab, role, effectiveExamId, refreshKey]);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  const getStatus = (exam) => {
    const now = new Date();
    const start = new Date(exam.startTime);
    const end = new Date(exam.endTime);

    if (now < start) return "Upcoming";
    if (now <= end) return "Live";
    return "Completed";
  };

  const percentage = (score, total) => {
    if (!total || total <= 0) return 0;
    return Math.round((score / total) * 100);
  };

  const renderExamCards = () => {
    if (loading) {
      return <div className="empty-state">Loading examinations...</div>;
    }

    if (error) {
      return <div className="message error">{error}</div>;
    }

    if (exams.length === 0) {
      return (
        <div className="empty-state">
          <h3>No examinations yet</h3>
          <p>
            {role === "student"
              ? "Your assigned examinations will appear here."
              : "Examinations you create will appear here."}
          </p>
        </div>
      );
    }

    return (
      <div className="exam-grid">
        {exams.map((exam) => {
          const status = getStatus(exam);

          return (
            <article className="exam-card" key={exam._id}>
              <div className="exam-card-top">
                <span className={`status-pill ${status.toLowerCase()}`}>
                  {status}
                </span>
                <span className="exam-menu">•••</span>
              </div>

              <h3>{exam.title}</h3>

              <p className="exam-description">
                {exam.description || "No description provided."}
              </p>

              <div className="exam-meta">
                <div>◷ {exam.durationMinutes} minutes</div>
                <div>✦ {exam.totalMarks ?? "—"} marks</div>
              </div>

              <div className="exam-date">
                <span>Scheduled start</span>
                <strong>{formatDate(exam.startTime)}</strong>
              </div>

              {role === "student" && (
                <button
                  className="exam-action"
                  disabled={status !== "Live"}
                  onClick={() => setActiveExam(exam)}
                >
                  {status === "Upcoming"
                    ? "Not started yet"
                    : status === "Completed"
                    ? "Exam ended"
                    : "Start examination"}
                  <span>→</span>
                </button>
              )}
            </article>
          );
        })}
      </div>
    );
  };

  const renderStudentResults = () => {
    if (myResults.length === 0) {
      return (
        <div className="empty-state">
          <h3>No results available yet</h3>
          <p>Your submitted examination results will appear here.</p>
        </div>
      );
    }

    return (
      <div className="results-list">
        {myResults.map((result) => (
          <div className="result-card" key={result._id}>
            <div>
              <h3>{result.exam?.title || "Examination"}</h3>
              <p>Submitted: {formatDate(result.submittedAt)}</p>
            </div>

            <div className="result-score">
              <strong>
                {result.score} / {result.totalMarks}
              </strong>
              <span>
                {percentage(result.score, result.totalMarks)}%
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderFacultyResults = () => {
    if (exams.length === 0) {
      return (
        <div className="empty-state">
          <h3>No examinations found</h3>
          <p>Create an examination first to view its results.</p>
        </div>
      );
    }

    return (
      <>
        <div className="results-filter">
          <label htmlFor="examSelector">Select examination</label>

          <select
            id="examSelector"
            value={effectiveExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
          >
            {exams.map((exam) => (
              <option key={exam._id} value={exam._id}>
                {exam.title}
              </option>
            ))}
          </select>
        </div>

        <h3 className="results-subheading">Student Results</h3>

        {examResults.length === 0 ? (
          <div className="empty-state">
            <h3>No submissions yet</h3>
            <p>Student submissions for this examination will appear here.</p>
          </div>
        ) : (
          <div className="results-table-wrapper">
            <table className="results-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Email</th>
                  <th>Score</th>
                  <th>Percentage</th>
                  <th>Submitted</th>
                </tr>
              </thead>

              <tbody>
                {examResults.map((result) => (
                  <tr key={result._id}>
                    <td>{result.student?.name || "Unknown"}</td>
                    <td>{result.student?.email || "—"}</td>
                    <td>
                      {result.score} / {result.totalMarks}
                    </td>
                    <td>
                      {percentage(result.score, result.totalMarks)}%
                    </td>
                    <td>{formatDate(result.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h3 className="results-subheading">Exam Analytics</h3>

        {analytics.length === 0 ? (
          <div className="empty-state">
            No analytics available until students submit examinations.
          </div>
        ) : (
          <div className="analytics-grid">
            {analytics.map((item) => (
              <div className="analytics-card" key={item._id}>
                <h3>{item.examTitle}</h3>

                <div className="analytics-stat">
                  <span>Total submissions</span>
                  <strong>{item.totalSubmissions}</strong>
                </div>

                <div className="analytics-stat">
                  <span>Average score</span>
                  <strong>
                    {item.averageScore} / {item.totalMarks}
                  </strong>
                </div>

                <div className="analytics-stat">
                  <span>Highest score</span>
                  <strong>{item.highestScore}</strong>
                </div>

                <div className="analytics-stat">
                  <span>Lowest score</span>
                  <strong>{item.lowestScore}</strong>
                </div>
              </div>
            ))}
          </div>
        )}

        <h3 className="results-subheading">Performance Distribution</h3>

        {distribution.length === 0 ? (
          <div className="empty-state">
            No performance data available yet.
          </div>
        ) : (
          <div className="distribution-list">
            {distribution.map((item, index) => (
              <div className="distribution-card" key={index}>
                <div>
                  <strong>{item._id.performance}</strong>
                  <span>
                    Exam:{" "}
                    {exams.find(
                      (exam) => exam._id === item._id.exam
                    )?.title || "Examination"}
                  </span>
                </div>

                <strong>{item.studentCount} students</strong>
              </div>
            ))}
          </div>
        )}
      </>
    );
  };

  if (activeExam) {
    return (
      <ExamAttempt
        exam={activeExam}
        onBack={() => setActiveExam(null)}
      />
    );
  }

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">E</div>
          <span>
            Exam<span className="brand-light">Flow</span>
          </span>
        </div>

        <div className="sidebar-label">WORKSPACE</div>

        <button
          className={`sidebar-link ${activeTab === "dashboard" ? "active" : ""}`}
          onClick={() => setActiveTab("dashboard")}
        >
          <span>▦</span> Dashboard
        </button>

        <button
          className={`sidebar-link ${activeTab === "examinations" ? "active" : ""}`}
          onClick={() => setActiveTab("examinations")}
        >
          <span>▤</span> Examinations
        </button>

        <button
          className={`sidebar-link ${activeTab === "results" ? "active" : ""}`}
          onClick={() => setActiveTab("results")}
        >
          <span>▥</span> Results & Reports
        </button>

        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="profile-details">
              <strong>{user?.name || "User"}</strong>
              <span>{roleName}</span>
            </div>
          </div>

          <button className="logout-button" onClick={onLogout}>
            ↪ Sign out
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div>
            <span className="topbar-label">
              WORKSPACE / {activeTab.toUpperCase()}
            </span>

            <h2>
              {activeTab === "dashboard"
                ? "Dashboard"
                : activeTab === "examinations"
                ? "Examinations"
                : "Results & Reports"}
            </h2>
          </div>

          <div className="topbar-user">
            <div className="avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div>
              <strong>{user?.name || "User"}</strong>
              <span>{roleName} account</span>
            </div>
          </div>
        </header>

        <section className="dashboard-content">
          {activeTab === "dashboard" && (
            <>
              <div className="welcome-section">
                <div>
                  <span className="form-tag">YOUR OVERVIEW</span>
                  <h1>
                    Hello, {user?.name?.split(" ")[0] || "there"} 👋
                  </h1>
                  <p>
                    {role === "student"
                      ? "Here's what's happening with your examinations."
                      : "Manage your examinations and monitor student progress."}
                  </p>
                </div>
                <div className="welcome-decoration">✦</div>
              </div>

              <div className="stat-grid">
                <div className="stat-card">
                  <div className="stat-icon purple">▤</div>
                  <span>Total examinations</span>
                  <strong>{exams.length}</strong>
                  <small>Available in your account</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon green">◷</div>
                  <span>Live examinations</span>
                  <strong>
                    {exams.filter((exam) => getStatus(exam) === "Live").length}
                  </strong>
                  <small>Currently within schedule</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon orange">◴</div>
                  <span>Upcoming examinations</span>
                  <strong>
                    {exams.filter((exam) => getStatus(exam) === "Upcoming").length}
                  </strong>
                  <small>Scheduled for later</small>
                </div>
              </div>
            </>
          )}

          {activeTab === "examinations" && (
            <>
              {isFaculty && <FacultyPanel />}

              <section className="exam-section">
                <div className="section-heading">
                  <div>
                    <h2>
                      {role === "student" ? "My examinations" : "Examination list"}
                    </h2>
                    <p>Examinations associated with your account</p>
                  </div>
                  <span className="exam-count">{exams.length} total</span>
                </div>

                {renderExamCards()}
              </section>
            </>
          )}

          {activeTab === "results" && (
            <section className="exam-section">
              <div className="section-heading">
                <div>
                  <h2>Results & Reports</h2>
                  <p>
                    {role === "student"
                      ? "Your examination performance"
                      : "Monitor student performance and examination analytics"}
                  </p>
                </div>

                <button
                  className="exam-action"
                  onClick={() => setRefreshKey((prev) => prev + 1)}
                >
                  ↻ Refresh
                </button>
              </div>

              {resultsLoading ? (
                <div className="empty-state">Loading results and analytics...</div>
              ) : resultsError ? (
                <div className="message error">{resultsError}</div>
              ) : role === "student" ? (
                renderStudentResults()
              ) : (
                renderFacultyResults()
              )}
            </section>
          )}
        </section>
      </main>
    </div>
  );
}
