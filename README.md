# ✨ My Todo List — MEAN Stack & Automated Deadline Studio

A full-stack **MEAN** (MongoDB, Express.js, Angular, Node.js) task management workspace featuring glassmorphic UI design (*Aurora Studio*), token-based authentication, per-user MongoDB isolation, custom Angular directives & pipes, and automated **48h / 24h email deadline reminders** powered by **Resend**.

🌐 **Live Application:** **[https://workflow.farahjmal.me](https://workflow.farahjmal.me)**  
⚡ **Live Backend API:** **[https://tp4-todo-api.onrender.com](https://tp4-todo-api.onrender.com)**

---

## 🚀 Key Features

- **MEAN Stack Architecture**: Angular frontend communicating with an Express + Mongoose REST API connected to MongoDB (`tododb`).
- **Authentication & Route Protection**:
  - Reactive login & registration form (`TodoReactiveForm`) backed by MongoDB `users`.
  - Session token persistence in `localStorage`, functional HTTP interceptor (`authInterceptor`), and route protection (`authorizationGuard`).
  - Dynamic navigation bar (`HeadBar`) switching between **Sign In** and **Sign Out** with live completion counter.
- **Interactive Task Workspace**:
  - Full CRUD synced with MongoDB (`GET /todos`, `GET /todos/:id`, `POST /todos/new`, `PUT /todos/update/:id`, `DELETE /todos/delete/:id`).
  - Child modal components for **Task Details** (`TodoDetail` with interactive Done check toggle), **Create Task** (`TodoTemplateDrivenForm`), and **Edit Task** (`UpdateTodo`).
  - Per-user task isolation (`userLogin` + `x-auth-token`), instant search, status/urgency filters, sorting, **Undo Delete** toast, SVG completion ring, and keyboard shortcuts (`/` to search, `N` for new task).
- **Custom Angular Directive & Pipe**:
  - **`app-todo` Directive (`TodoDirective`)**: Uses `ElementRef` and `@HostListener('mouseenter' / 'mouseleave')` to apply dynamic elevation shadows on hover.
  - **`todo` Pipe (`TodoPipe`)**: Uses `.getTime()` to highlight pending tasks due in less than 2 days with a red alert contour.
- **Automated Email Deadline Alerts (48h & 24h)**:
  - Interactive **Notification Center** (`🔔`) in the header with urgent deadline counter, per-task manual reminder trigger, preference toggles (`48h`, `24h`, custom recipient email), and **Test Email** action.
  - Automatic HTML reminders sent via **Resend** (`farahjmal.me` verified domain) immediately on urgent task creation/update, on server startup, and on an hourly GitHub Actions schedule (`.github/workflows/deadline-reminders.yml`).

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Angular 22, TypeScript, Bootstrap 5, FontAwesome, CSS Glassmorphism |
| **Backend** | Node.js, Express 5, Mongoose 9, CORS, Body-Parser |
| **Database** | MongoDB (Local / MongoDB Atlas `tododb`) |
| **Email & Automation** | Resend API (`farahjmal.me` DKIM/SPF/DMARC), GitHub Actions (`cron`) |
| **Hosting** | GitHub Pages (`workflow.farahjmal.me`) & Render (`tp4-todo-api`) |

---

## 📂 Project Structure

```text
tp 4/
├── .github/workflows/
│   ├── deploy.yml                 # Builds & deploys Angular frontend to GitHub Pages
│   └── deadline-reminders.yml     # Hourly scheduled check for upcoming deadlines
├── todo-service/                  # Express + Mongoose REST API (port 3000)
│   ├── controller/
│   │   ├── controller.js          # Todo CRUD & instant deadline trigger
│   │   ├── auth.controller.js     # Login, register & default user seeding
│   │   └── notification.controller.js
│   ├── db/db.js                   # MongoDB connection (Atlas MONGO_URI or local tododb)
│   ├── model/
│   │   ├── model.js               # Todo Mongoose schema
│   │   └── user.model.js          # User & notification preferences schema
│   ├── services/mailer.service.js # HTML email template & Resend / fallback mailers
│   └── server.js
├── todo-frontend/                 # Angular 22 application (port 4200)
│   ├── public/CNAME                # Custom domain (workflow.farahjmal.me)
│   └── src/
│       ├── environments/api.ts    # Switches proxy (local) vs Render (production)
│       ├── proxy.config.json      # Local dev proxy to localhost:3000
│       └── app/
│           ├── components/        # head-bar, todo-list, todo-detail, forms, notification-center
│           ├── directives/        # app-todo hover shadow directive
│           ├── pipes/             # todo < 2 days deadline pipe
│           ├── services/          # todo, auth, authorization, notification
│           ├── interceptors/      # authInterceptor (attaches x-auth-token)
│           └── interfaces/        # Todo & User TypeScript interfaces
└── todos.json                     # Sample seed tasks
```

---

## 💻 Running Locally

### Prerequisites
- **Node.js** (v22+)
- **MongoDB** running locally on `mongodb://localhost:27017/tododb` (or set `MONGO_URI`)

### 1. Start the Backend (`todo-service`)
```powershell
cd todo-service
npm install
npm start
```
The API runs on `http://localhost:3000`.

### 2. Start the Frontend (`todo-frontend`)
```powershell
cd todo-frontend
npm install
npm start
```
Open `http://localhost:4200` in your browser.

### Demo Account (or register your own!)
- **Login**: `mail@gmail.com`
- **Password**: `bingo`

---

## 🎓 Academic Context
Built for **3BI — IHEC Carthage (A.U 2026–2027)** · *Framework de développement web — TP4 (MEAN Stack)*.  
Developed by **Farah Jemal** ([@farah-jemal](https://github.com/farah-jemal)).
