import express from "express";

import {protect,authorizeRoles} from "../middleware/authMiddleware.js";
import {getMyResults,getExamResults,getExamAnalytics,getPerformanceDistribution} from "../controllers/resultControllers.js";
const router = express.Router();

// Student views personal results
router.get(
  "/my-results",
  protect,
  authorizeRoles("student"),
  getMyResults
);

// Faculty and admin view exam results
router.get(
  "/exam/:examId",
  protect,
  authorizeRoles("faculty", "admin"),
  getExamResults
);

router.get(
  "/analytics",
  protect,
  authorizeRoles("faculty", "admin"),
  getExamAnalytics
);

router.get(
  "/performance-distribution",
  protect,
  authorizeRoles("faculty", "admin"),
  getPerformanceDistribution
);

export default router;