import Question from "../models/question.js";

// CREATE QUESTION
export const createQuestion = async (req, res, next) => {
  try {
    const {
      questionText,
      options,
      correctAnswer,
      topic,
      difficulty,
      marks
    } = req.body;

    if (
      !questionText ||
      !options ||
      !Array.isArray(options) ||
      options.length !== 4 ||
      correctAnswer === undefined ||
      !topic ||
      !marks
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required question details and exactly four options"
      });
    }

    if (
      !Number.isInteger(correctAnswer) ||
      correctAnswer < 0 ||
      correctAnswer > 3
    ) {
      return res.status(400).json({
        success: false,
        message: "Correct answer must be an option index from 0 to 3"
      });
    }

    const question = await Question.create({
      questionText,
      options: options.map(option => ({ optionText: option })),
      correctAnswer,
      topic,
      difficulty,
      marks,
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: "Question created successfully",
      question: {
        id: question._id,
        questionText: question.questionText,
        options: question.options,
        topic: question.topic,
        difficulty: question.difficulty,
        marks: question.marks
      }
    });

  } catch (error) {
    next(error);
  }
};

// GET ALL QUESTIONS
export const getQuestions = async (req, res, next) => {
  try {
    const questions = await Question.find()
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: questions.length,
      questions
    });

  } catch (error) {
    next(error);
  }
};

// UPDATE QUESTION
export const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found"
      });
    }

    // Only the creator or admin can edit
    if (
      question.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot update this question"
      });
    }

    const allowedFields = [
      "questionText",
      "options",
      "correctAnswer",
      "topic",
      "difficulty",
      "marks"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        question[field] =
          field === "options"
            ? req.body[field].map(option => ({ optionText: option }))
            : req.body[field];
      }
    }

    await question.save();

    res.status(200).json({
      success: true,
      message: "Question updated successfully"
    });

  } catch (error) {
    next(error);
  }
};

// DELETE QUESTION
export const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found"
      });
    }

    if (
      question.createdBy.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You cannot delete this question"
      });
    }

    await question.deleteOne();

    res.status(200).json({
      success: true,
      message: "Question deleted successfully"
    });

  } catch (error) {
    next(error);
  }
};
