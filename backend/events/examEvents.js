
import EventEmitter from "node:events";

const examEvents = new EventEmitter();

// Listen for exam creation
examEvents.on("examCreated", (data) => {
    console.log("EVENT: New exam created!");
    console.log("Exam:", data.title);
    console.log("Exam ID:", data.examId);
});

// Listen for exam submission
examEvents.on("attemptSubmitted", (data) => {
    console.log("EVENT: Student submitted an exam!");
    console.log("Student ID:", data.studentId);
    console.log("Exam ID:", data.examId);
    console.log("Score:", data.score);
});

export default examEvents;
