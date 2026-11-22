import mongoose from "mongoose";

const attemptSchema = new mongoose.Schema(
  {
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true
    },

    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    answers: [
      {
        question: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true
        },

        selectedOption: {
          type: Number,
          min: 0,
          max: 3
        }
      }
    ],

    score: {
      type: Number,
      default: 0
    },

    totalMarks: {
      type: Number,
      required: true
    },

    startedAt: {
      type: Date,
      required: true
    },

    submittedAt: {
      type: Date
    },

    status: {
      type: String,
      enum: ["in-progress", "submitted", "expired"],
      default: "in-progress"
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate attempts for the same exam and student
attemptSchema.index(
  { exam: 1, student: 1 },
  { unique: true }
);

export default mongoose.model("Attempt", attemptSchema);
