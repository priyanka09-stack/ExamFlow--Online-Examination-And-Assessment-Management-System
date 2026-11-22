
import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/user.js";

dotenv.config();

const createAdmin = async () => {
    try {
        await connectDB();

        const email = "admin@example.com";
        const existingAdmin = await User.findOne({ email });

        if (existingAdmin) {
            console.log("Admin already exists!");
            return;
        }

        await User.create({
            name: "System Admin",
            email,
            password: "Admin@12345",
            role: "admin"
        });

        console.log("Admin created successfully!");
        console.log("Email:", email);

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
