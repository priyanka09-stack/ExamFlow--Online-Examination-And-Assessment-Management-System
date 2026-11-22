import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/user.js";
import Exam from "../models/exam.js";

const initializeExamSocket = (httpServer) => {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL,
            methods: ["GET", "POST"],
            credentials: true
        }
    });

    // Authenticate socket connections using JWT
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decoded = jwt.verify(
                token,
                process.env.JWT_ACCESS_SECRET
            );

            const user = await User.findById(decoded.id);

            if (!user) {
                return next(new Error("User not found"));
            }

            socket.user = user;
            next();

        } catch (error) {
            next(new Error("Invalid or expired token"));
        }
    });

    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.user.email);

        // Join a specific exam's monitoring room
        socket.on("exam:join", async (examId, callback) => {
            try {
                if (!mongoose.isValidObjectId(examId)) {
                    return callback?.({
                        success: false,
                        message: "Invalid exam ID"
                    });
                }

                const filter = { _id: examId };

                if (socket.user.role === "faculty") {
                filter.createdBy = socket.user._id;
                } else if (socket.user.role !== "admin") {
                    return callback?.({
                        success: false,
                        message: "Access denied"
                    });
                }

                const exam = await Exam.findOne(filter);

                if (!exam) {
                    return callback?.({
                        success: false,
                        message: "Exam not found or access denied"
                    });
                }

                socket.join(`exam:${examId}`);

                callback?.({
                    success: true,
                    message: "Joined exam room successfully"
                });

            } catch (error) {
                callback?.({
                    success: false,
                    message: "Unable to join exam room"
                });
            }
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.user.email);
        });
    });

    return io;
};

export default initializeExamSocket;
