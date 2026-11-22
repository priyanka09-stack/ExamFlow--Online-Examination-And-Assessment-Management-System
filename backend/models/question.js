import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    questionText: {
      type: String,
      required: true,
      trim: true
    },

    options: {
      type: [
        {
          optionText: {
            type: String,
            required: true
          }
        }
      ],
      validate: {
        validator: function (value) {
          return value.length === 4;
        },
        message: "Exactly four options are required"
      }
    },

    correctAnswer: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
      select: false
    },

    topic: {
      type: String,
      required: true,
      trim: true
    },

    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "easy"
    },

    marks: {
      type: Number,
      required: true,
      min: 1
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

// Indexes for filtering questions
questionSchema.index({ topic: 1, difficulty: 1 });

const Question = mongoose.model("Question", questionSchema);

export default Question;
