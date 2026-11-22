
import mongoose from "mongoose";
import Attempt from "../models/attempt.js";
import Exam from "../models/exam.js";

// STUDENT: View own results
export const getMyResults = async (req, res, next) => {
  try {
    const results = await Attempt.find({
      student: req.user._id,
      status: "submitted"
    })
      .populate("exam", "title totalMarks startTime")
      .select("score totalMarks status startedAt submittedAt");

    res.status(200).json({
      success: true,
      count: results.length,
      results
    });
  } catch (error) {
    next(error);
  }
};

// FACULTY: View results of a particular exam
export const getExamResults = async (req, res, next) => {
  try {
    const { examId } = req.params;

    if (!mongoose.isValidObjectId(examId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID"
      });
    }

    const filter = { _id: examId };

    if (req.user.role === "faculty") {
      filter.createdBy = req.user._id;
    }

    const exam = await Exam.findOne(filter);

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found or access denied"
      });
    }

    const results = await Attempt.find({
      exam: examId,
      status: "submitted"
    })
      .populate("student", "name email")
      .select("score totalMarks status submittedAt");

    res.status(200).json({
      success: true,
      exam: exam.title,
      count: results.length,
      results
    });
  } catch (error) {
    next(error);
  }
};


export const getExamAnalytics = async (req, res, next) => {
  try {
    const pipeline = [
      {
        $match: {
          status: "submitted"
        }
      },
      {
        $lookup: {
          from: "exams",
          localField: "exam",
          foreignField: "_id",
          as: "examInfo"
        }
      },
      {
        $unwind: "$examInfo"
      }
    ];

    // Faculty can only see their own exams
    if (req.user.role === "faculty") {
      pipeline.push({
        $match: {
          "examInfo.createdBy": new mongoose.Types.ObjectId(
            req.user._id
          )
        }
      });
    }

    pipeline.push(
      {
        $group: {
          _id: "$exam",
          examTitle: {
            $first: "$examInfo.title"
          },
          totalSubmissions: {
            $sum: 1
          },
          averageScore: {
            $avg: "$score"
          },
          highestScore: {
            $max: "$score"
          },
          lowestScore: {
            $min: "$score"
          },
          totalMarks: {
            $first: "$totalMarks"
          }
        }
      },
      {
        $project: {
          _id: 1,
          examTitle: 1,
          totalSubmissions: 1,
          averageScore: {
            $round: ["$averageScore", 2]
          },
          highestScore: 1,
          lowestScore: 1,
          totalMarks: 1
        }
      }
    );

    const analytics = await Attempt.aggregate(pipeline);

    res.status(200).json({
      success: true,
      analytics
    });

  } catch (error) {
    next(error);
  }
};



export const getPerformanceDistribution = async (req, res, next) => {
  try {
    const pipeline = [
      {
        $match: {
          status: "submitted",
          totalMarks: { $gt: 0 }
        }
      },
      {
        $lookup: {
          from: "exams",
          localField: "exam",
          foreignField: "_id",
          as: "examInfo"
        }
      },
      {
        $unwind: "$examInfo"
      }
    ];

    if (req.user.role === "faculty") {
      pipeline.push({
        $match: {
          "examInfo.createdBy": new mongoose.Types.ObjectId(
            req.user._id
          )
        }
      });
    }

    pipeline.push(
      {
        $addFields: {
          percentage: {
            $multiply: [
              { $divide: ["$score", "$totalMarks"] },
              100
            ]
          }
        }
      },
      {
        $addFields: {
          performance: {
            $switch: {
              branches: [
                {
                  case: { $gte: ["$percentage", 80] },
                  then: "Excellent"
                },
                {
                  case: { $gte: ["$percentage", 60] },
                  then: "Good"
                },
                {
                  case: { $gte: ["$percentage", 40] },
                  then: "Average"
                }
              ],
              default: "Needs Improvement"
            }
          }
        }
      },
      {
        $group: {
          _id: {
            exam: "$exam",
            performance: "$performance"
          },
          studentCount: {
            $sum: 1
          }
        }
      },
      {
        $sort: {
          "_id.exam": 1
        }
      }
    );

    const distribution = await Attempt.aggregate(pipeline);

    res.status(200).json({
      success: true,
      distribution
    });

  } catch (error) {
    next(error);
  }
};


