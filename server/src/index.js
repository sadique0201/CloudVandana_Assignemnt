import "dotenv/config";
import express from "express";
import cors from "cors";
import session from "express-session";
import authRoutes from "./routes/auth.js";
import objectRoutes from "./routes/objects.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false, // set to true when served over HTTPS in production
      maxAge: 1000 * 60 * 60 * 2, // 2 hours
    },
  })
);

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "CloudVandana Salesforce CRUD backend is running." });
});

app.use("/auth", authRoutes);
app.use("/api/objects", objectRoutes);

app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
