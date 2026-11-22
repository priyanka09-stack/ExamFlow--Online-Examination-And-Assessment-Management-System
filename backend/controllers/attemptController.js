
import mongoose from "mongoose";
import Exam from "../models/exam.js";
import Attempt from "../models/attempt.js";
import Question from "../models/question.js";
import examEvents from "../events/examEvents.js";

// ==========================================
// START EXAM
// ==========================================

export const startExam = async (req, res, next) => {
  try {
    const { examId } = req.params;

    // Validate exam ID
    if (!mongoose.isValidObjectId(examId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID"
      });
    }

    // Find exam assigned to the logged-in student
    const exam = await Exam.findOne({
      _id: examId,
      assignedTo: req.user._id
    }).populate(
      "questions",
      "questionText options topic difficulty marks"
    );

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found or not assigned to you"
      });
    }

    const now = new Date();

    // Check for an existing attempt FIRST
    let attempt = await Attempt.findOne({
      exam: examId,
      student: req.user._id
    });

    if (attempt) {
      // Do not allow another attempt after submission/expiry
      if (attempt.status !== "in-progress") {
        return res.status(409).json({
          success: false,
          message: "This examination has already been submitted or expired."
        });
      }

      // Calculate original deadline
      const deadline = new Date(
        Math.min(
          attempt.startedAt.getTime() +
            exam.durationMinutes * 60 * 1000,
          exam.endTime.getTime()
        )
      );

      // Expire attempt if time is over
      if (now >= deadline) {
        attempt.status = "expired";
        attempt.submittedAt = now;
        await attempt.save();

        return res.status(400).json({
          success: false,
          message: "Your examination time has expired."
        });
      }

      // Resume existing attempt
      return res.status(200).json({
        success: true,
        message: "Resuming your existing examination",
        attemptId: attempt._id,
        startedAt: attempt.startedAt,
        durationMinutes: exam.durationMinutes,
        questions: exam.questions
      });
    }

    // Schedule checks for a NEW attempt
    if (now < exam.startTime) {
      return res.status(400).json({
        success: false,
        message: "Exam has not started yet"
      });
    }

    if (now >= exam.endTime) {
      return res.status(400).json({
        success: false,
        message: "Exam schedule has ended"
      });
    }

    // Create a new attempt
    try {
      attempt = await Attempt.create({
        exam: examId,
        student: req.user._id,
        totalMarks: exam.totalMarks,
        startedAt: now
      });

    } catch (error) {
      // Handle simultaneous requests using unique index
      if (error.code === 11000) {
        attempt = await Attempt.findOne({
          exam: examId,
          student: req.user._id
        });

        if (attempt && attempt.status === "in-progress") {
          const deadline = new Date(
            Math.min(
              attempt.startedAt.getTime() +
                exam.durationMinutes * 60 * 1000,
              exam.endTime.getTime()
            )
          );

          if (new Date() < deadline) {
            return res.status(200).json({
              success: true,
              message: "Resuming your existing examination",
              attemptId: attempt._id,
              startedAt: attempt.startedAt,
              durationMinutes: exam.durationMinutes,
              questions: exam.questions
            });
          }
        }

        return res.status(409).json({
          success: false,
          message: "An attempt already exists for this examination."
        });
      }

      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Exam started successfully",
      attemptId: attempt._id,
      startedAt: attempt.startedAt,
      durationMinutes: exam.durationMinutes,
      questions: exam.questions
    });

  } catch (error) {
    next(error);
  }
};


// ==========================================
// SUBMIT EXAM
// ==========================================

export const submitExam = async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const { answers } = req.body;

    // Validate attempt ID
    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attempt ID"
      });
    }

    // Validate answers array
    if (!Array.isArray(answers)) {
      return res.status(400).json({
        success: false,
        message: "Answers must be an array"
      });
    }

    // Find attempt belonging to logged-in student
    const attempt = await Attempt.findOne({
      _id: attemptId,
      student: req.user._id
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Attempt not found"
      });
    }

    // Prevent multiple submissions
    if (attempt.status !== "in-progress") {
      return res.status(409).json({
        success: false,
        message: "This exam has already been submitted"
      });
    }

    const exam = await Exam.findById(attempt.exam);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found"
      });
    }

    // Calculate deadline using server time
    const deadline = new Date(
      Math.min(
        attempt.startedAt.getTime() +
          exam.durationMinutes * 60 * 1000,
        exam.endTime.getTime()
      )
    );

    const now = new Date();

    if (now >= deadline) {
      attempt.status = "expired";
      attempt.submittedAt = now;
      await attempt.save();

      return res.status(400).json({
        success: false,
        message: "Exam time has expired"
      });
    }

    // Reject duplicate question IDs
    const submittedIds = answers.map(
      answer => String(answer.questionId)
    );

    if (new Set(submittedIds).size !== submittedIds.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate answers are not allowed"
      });
    }

    // Verify submitted questions belong to this exam
    const examQuestionIds = exam.questions.map(
      id => id.toString()
    );

    for (const answer of answers) {
      if (!mongoose.isValidObjectId(answer.questionId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid question ID"
        });
      }

      if (!examQuestionIds.includes(String(answer.questionId))) {
        return res.status(400).json({
          success: false,
          message: "Submitted question does not belong to this exam"
        });
      }

      if (
        !Number.isInteger(answer.selectedOption) ||
        answer.selectedOption < 0 ||
        answer.selectedOption > 3
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid selected option"
        });
      }
    }

    // Retrieve correct answers privately
    const questions = await Question.find({
      _id: { $in: exam.questions }
    }).select("+correctAnswer");

    let score = 0;

    const savedAnswers = answers.map(answer => {
      const question = questions.find(
        q => q._id.toString() === String(answer.questionId)
      );

      if (
        question &&
        question.correctAnswer === answer.selectedOption
      ) {
        score += question.marks;
      }

      return {
        question: answer.questionId,
        selectedOption: answer.selectedOption
      };
    });

    // Save evaluated result
    attempt.answers = savedAnswers;
    attempt.score = score;
    attempt.status = "submitted";
    attempt.submittedAt = now;

    await attempt.save();

    // Notify faculty through Socket.IO
    const io = req.app.get("io");

    if (io) {
      io.to(`exam:${attempt.exam}`).emit("exam:submission", {
        studentId: attempt.student,
        examId: attempt.exam,
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        submittedAt: attempt.submittedAt
      });
    }

    // Emit EventEmitter notification
    examEvents.emit("attemptSubmitted", {
      studentId: attempt.student,
      examId: attempt.exam,
      score: attempt.score
    });

    return res.status(200).json({
      success: true,
      message: "Exam submitted successfully",
      result: {
        attemptId: attempt._id,
        score: attempt.score,
        totalMarks: attempt.totalMarks,
        status: attempt.status
      }
    });

  } catch (error) {
    next(error);
  }
};
