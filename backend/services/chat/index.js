import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
dotenv.config();
import router from "./routes/chat.routes.js"
import cookieParser from 'cookie-parser';

const port = process.env.PORT || 8002;
const app = express();
app.use(express.json());
app.use(cookieParser());


app.use("/" , router)

app.use("/", (req, res) => {
  res.send("chat service is running");
});

app.listen(port, () => {
  console.log(`chat started on port ${port}`);
  connectDB();
});