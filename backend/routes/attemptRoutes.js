import express from "express";

import {startExam,submitExam} from "../controllers/attemptController.js";
import {protect,authorizeRoles} from "../middleware/authMiddleware.js";

const router = express.Router();

// Only students can attempt exams
router.use(protect, authorizeRoles("student"));

router.post("/:examId/start", startExam);

router.post("/:attemptId/submit", submitExam);

export default router;
