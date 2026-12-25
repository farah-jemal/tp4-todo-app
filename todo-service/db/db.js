const mongoose = require("mongoose");

const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/tododb";

const db = mongoose
.connect(mongoUri)
.then(() => console.log("Connected to the database"))
.catch((err) => console.error("Database connection error:", err));

