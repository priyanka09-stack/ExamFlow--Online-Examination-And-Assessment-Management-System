import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/user.js";

dotenv.config();

const createFaculty = async () => {
  try {
    await connectDB();

    const email = "faculty@example.com";
    const password = "Faculty@12345";

    // Check whether faculty already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      console.log("Faculty account already exists!");
      return;
    }

    // Create faculty account
    // User model automatically hashes the password
    await User.create({
      name: "Test Faculty",
      email,
      password,
      role: "faculty"
    });

    console.log("Faculty account created successfully!");
    console.log("Email:", email);
    console.log("Password:", password);

  } catch (error) {
    console.error("Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createFaculty();
