const express = require('express');
const app = express();
const port = 3000;
const db = require("./db/db");
const todoRouter = require("./controller/controller");
const authRouter = require("./controller/auth.controller");
const cors = require('cors');
const bodyParser = require('body-parser');


app.use(cors());
app.use(bodyParser.json());

app.use("/", todoRouter);
app.use("/auth", authRouter);


app.listen(port, () => {
 console.log(`Example app listening on port ${port}`);
});