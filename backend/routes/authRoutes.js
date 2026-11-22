import express from "express";

import {registerUser,loginUser} from "../controllers/authControllers.js";
import {protect,authorizeRoles} from "../middleware/authMiddleware.js";
import {refreshAccessToken,logoutUser} from "../controllers/authControllers.js";
const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/refresh", refreshAccessToken);
router.post("/logout", logoutUser);
// Any logged-in user can access this
router.get("/me", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "Protected route accessed successfully",
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role
    }
  });
});

// Only faculty and admin can access this
router.get(
  "/faculty-dashboard",
  protect,
  authorizeRoles("faculty", "admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to the Faculty Dashboard"
    });
  }
);

// Only admin can access this
router.get(
  "/admin-dashboard",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome to the Admin Dashboard"
    });
  }
);

export default router;
