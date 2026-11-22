import mongoose from "mongoose";
import Exam from "../models/exam.js";
import Question from "../models/question.js";
import User from "../models/user.js";
import examEvents from "../events/examEvents.js";
// CREATE EXAM
export const createExam = async (req, res, next) => {
  try {
    const {
      title,
      description,
      questions,
      assignedTo,
      startTime,
      endTime,
      durationMinutes
    } = req.body;

    // Basic validation
    if (
      !title ||
      !Array.isArray(questions) ||
      questions.length === 0 ||
      !Array.isArray(assignedTo) ||
      assignedTo.length === 0 ||
      !startTime ||
      !endTime ||
      !durationMinutes
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required exam details"
      });
    }

    if (!Number.isInteger(durationMinutes) || durationMinutes < 1) {
      return res.status(400).json({
        success: false,
        message: "Duration must be a positive whole number"
      });
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid exam start and end times"
      });
    }

    // Validate IDs
    const allIds = [...questions, ...assignedTo];

    if (!allIds.every(id => mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: "One or more question/student IDs are invalid"
      });
    }

    if (new Set(questions).size !== questions.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate questions are not allowed"
      });
    }

    if (new Set(assignedTo).size !== assignedTo.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate students are not allowed"
      });
    }

    // Verify all selected questions exist
    const questionDocs = await Question.find({
      _id: { $in: questions }
    });

    if (questionDocs.length !== questions.length) {
      return res.status(400).json({
        success: false,
        message: "One or more questions do not exist"
      });
    }

    // Verify assigned users are students
    const students = await User.find({
      _id: { $in: assignedTo },
      role: "student"
    });

    if (students.length !== assignedTo.length) {
      return res.status(400).json({
        success: false,
        message: "One or more assigned users are not valid students"
      });
    }

    // Calculate marks on the backend
    const totalMarks = questionDocs.reduce(
      (sum, question) => sum + question.marks,
      0
    );

    const exam = await Exam.create({
      title,
      description,
      questions,
      assignedTo,
      startTime: start,
      endTime: end,
      durationMinutes,
      totalMarks,
      createdBy: req.user._id
    });

    examEvents.emit("examCreated", {
    title: exam.title,
    examId: exam._id
    });

    res.status(201).json({
      success: true,
      message: "Exam created successfully",
      exam
    });

  } catch (error) {
    next(error);
  }
};

// GET EXAMS
export const getExams = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user.role === "student") {
      // Students see only exams assigned to them
      filter.assignedTo = req.user._id;
    } else if (req.user.role === "faculty") {
      // Faculty see exams they created
      filter.createdBy = req.user._id;
    }
    // Admin can see all exams

    const exams = await Exam.find(filter)
      .populate("questions", "questionText options topic difficulty marks")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    res.status(200).json({
      success: true,
      count: exams.length,
      exams
    });

  } catch (error) {
    next(error);
  }
};

// GET ONE EXAM
export const getExamById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID"
      });
    }

    let filter = { _id: req.params.id };

    if (req.user.role === "student") {
      filter.assignedTo = req.user._id;
    } else if (req.user.role === "faculty") {
      filter.createdBy = req.user._id;
    }

    const exam = await Exam.findOne(filter)
      .populate("questions", "questionText options topic difficulty marks")
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email");

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found or you do not have access"
      });
    }

    res.status(200).json({
      success: true,
      exam
    });

  } catch (error) {
    next(error);
  }
};
