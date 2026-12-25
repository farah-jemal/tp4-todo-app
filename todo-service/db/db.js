const mongoose = require("mongoose");

const db =mongoose
.connect("mongodb://localhost:27017/tododb")
.then(() => console.log("Connected to the database"))
.catch((err) => console.error("Database connection error:", err));

