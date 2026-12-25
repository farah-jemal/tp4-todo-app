const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
const db = require("./db/db");
const todoRouter = require("./controller/controller");
const authRouter = require("./controller/auth.controller");
const cors = require('cors');
const bodyParser = require('body-parser');


app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token']
}));
app.use(bodyParser.json());

app.get("/", (req, res) => {
  res.json({ status: "TP4 Todo API is running" });
});

app.use("/", todoRouter);
app.use("/auth", authRouter);


app.listen(port, () => {
 console.log(`Example app listening on port ${port}`);
});