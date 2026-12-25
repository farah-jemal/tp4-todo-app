const express = require('express');
const app = express();
const port = process.env.PORT || 3000;
const db = require("./db/db");
const todoRouter = require("./controller/controller");
const authRouter = require("./controller/auth.controller");
const { router: notificationRouter, processDeadlinesForUsers } = require("./controller/notification.controller");
const { isMailerConfigured } = require("./services/mailer.service");
const User = require("./model/user.model");
const cors = require('cors');
const bodyParser = require('body-parser');


app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token', 'x-cron-secret']
}));
app.use(bodyParser.json());

app.get("/", (req, res) => {
  res.json({ status: "TP4 Todo API is running" });
});

app.use("/", todoRouter);
app.use("/auth", authRouter);
app.use("/notifications", notificationRouter);

// Vérification automatique horaire lorsque le serveur est actif et RESEND_API_KEY est configurée
if (isMailerConfigured()) {
  setInterval(async () => {
    try {
      const users = await User.find();
      const summary = await processDeadlinesForUsers(users);
      if (summary.emailsSent > 0) {
        console.log("[AUTO-REMINDER]", summary);
      }
    } catch (err) {
      console.error("[AUTO-REMINDER ERROR]", err.message);
    }
  }, 60 * 60 * 1000);
}


app.listen(port, () => {
 console.log(`Example app listening on port ${port}`);
});
