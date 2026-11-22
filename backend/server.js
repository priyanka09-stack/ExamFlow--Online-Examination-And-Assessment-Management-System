import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import connectdb from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import questionRoutes from "./routes/questionRoutes.js";
import examRoutes from "./routes/examRoutes.js";
import attemptRoutes from "./routes/attemptRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";
import { createServer } from "node:http";
import initializeExamSocket from "./sockets/examSocket.js";
dotenv.config()

const app = express()
const httpServer = createServer(app);
const io = initializeExamSocket(httpServer);

app.set("io", io);

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));

app.use(express.json())
app.use(morgan("dev"))
app.use("/api/auth", authRoutes);
app.use("/api/questions", questionRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/attempts", attemptRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/results", resultRoutes);
app.use(notFound);
app.use(errorHandler);
app.get('/api/health',(req,res)=>{
    res.status(200).json({
        success:true,
        message:"API is successful"
    })
})

app.get("/api/exam-check", (req, res) => {
  res.json({
    success: true,
    message: "This server is running the latest code!"
  });
});

const server = async()=>{
    try{
        await connectdb();
       httpServer.listen(process.env.PORT || 5000, () => {
        console.log(`Server running on PORT ${process.env.PORT || 5000}`);
});
    }catch(err){
        console.log("Error:",err.message)
        process.exit(1)
    }
}
server();
