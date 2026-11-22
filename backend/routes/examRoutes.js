import express from "express";

import {createExam,getExams,getExamById} from "../controllers/examControllers.js";

import {protect,authorizeRoles} from "../middleware/authMiddleware.js";

const router = express.Router();

// Every exam route requires authentication
router.use(protect);

router.post("/test", (req, res) => {
  res.json({
    success: true,
    message: "Exam route is working!"
  });
});
// Faculty and admin can create exams
router.post("/",
  authorizeRoles("faculty", "admin"),
  createExam
);

// Logged-in users can see exams they are allowed to access
router.get("/", getExams);

router.get("/:id", getExamById);

export default router;
