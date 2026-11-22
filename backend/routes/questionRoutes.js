import express from "express";

import {createQuestion,getQuestions,updateQuestion,deleteQuestion} from "../controllers/questionControllers.js";

import {protect,authorizeRoles} from "../middleware/authMiddleware.js";

const router = express.Router();

// All question routes require login
router.use(protect);

// Only faculty and admin can manage the question bank
router.use(authorizeRoles("faculty", "admin"));

router.post("/", createQuestion);
router.get("/", getQuestions);
router.put("/:id", updateQuestion);
router.delete("/:id", deleteQuestion);

export default router;