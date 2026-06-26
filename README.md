# LeadFlow CRM 🚀

LeadFlow CRM is a full-featured, production-ready MERN (MongoDB, Express, React, Node.js) Customer Relationship Management application. Built with React (Vite, TypeScript, Ant Design) and Express, it features robust JWT authentication, Refresh Tokens, Role-Based Access Control, real-time web socket alerts, automated lead scoring rules, bulk CSV import/export capabilities, and interactive Recharts data visualization.

---

## 🏗️ Folder Structure

```
leadflow-crm/
├── backend/
│   ├── config/          # DB connection, Socket.io configuration
│   ├── controllers/     # API request handlers (auth, leads, comments, etc.)
│   ├── middleware/      # Authentication, role permissions, rate limiting, error handling
│   ├── models/          # Mongoose database schemas (User, Lead, Comment, Reminder, etc.)
│   ├── routes/          # Express routing endpoints
│   ├── services/        # Scoring triggers, file uploads, email sending
│   ├── utils/           # Helper scripts (JWT tokens)
│   ├── validators/      # express-validator schemes
│   ├── uploads/         # Fallback disk storage for uploads
│   ├── server.js        # Main Express server entry point
│   ├── .env.example     # Environment setup template
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/  # Shared layouts, visual cards, charts
│   │   ├── contexts/    # Auth, Theme, and Socket context providers
│   │   ├── hooks/       # Custom hooks (useAuth, useThemeMode, useSocket)
│   │   ├── layouts/     # AuthLayout (auth pages), DashboardLayout (app layout)
│   │   ├── pages/       # Login, Register, Dashboards, Leads, Details, Team, Reports, Profile, Settings
│   │   ├── routes/      # Protected routes wrapper
│   │   ├── services/    # Axios instance with transparent refresh token interceptor
│   │   ├── index.css    # Premium CSS variables (Dark Theme, Glassmorphism, badges)
│   │   ├── App.tsx      # Main wrapper & Route declarations
│   │   └── main.tsx
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── package.json
│
├── package.json         # Root orchestration runner
└── README.md
```

---

## 🛠️ Tech Stack & Features

- **Frontend**: React (Vite), TypeScript, Ant Design v5, React Router v6, TanStack React Query, Axios, Recharts (Pie, Bar, Line, Funnel, User Stacked Charts).
- **Backend**: Node.js, Express.js, Socket.io, Multer, CSV Parser, Helmet, CORS, Express-Rate-Limit.
- **Database**: MongoDB & Mongoose ODM.
- **Authentication**: JWT Access Token (15m expiry) + Refresh Token (7d expiry) saved in HttpOnly cookie / local storage with auto-refresh response interceptor.
- **Lead Scoring**: Automated status mapping. Escalates score to **Hot** (71-100) -> auto-reassigns to Manager, schedules follow-up reminder, registers notifications (Socket.io + DB), and sends email notification.
- **CSV Handling**: Bulk CSV Leads Import (`Name, Email, Phone, Company, Source, Score, Notes`) and instant CSV leads Export.
- **File Uploads**: Cloudinary integration with local storage fallback (`uploads/`).
- **Emails**: Nodemailer with custom SMTP config and Ethereal Mail sandbox mode fallback for dev testing.

---

## 🚀 Local Development Setup

### Prerequisites
- Node.js (v18 or higher)
- MongoDB running locally (`mongodb://127.0.0.1:27017/leadflow-crm`)

### Installation & Execution
1. Clone the project and navigate to the project directory.
2. Run the root dependency installer:
   ```bash
   npm run install-all
   ```
   *This automatically installs dependencies in the root, `/backend`, and `/frontend` folders.*
3. Configure the environment:
   - Check `backend/.env.example`.
   - A default `.env` is already configured for local running (Port 5000, local DB, local secrets).
4. Run both the frontend and backend simultaneously in dev mode:
   ```bash
   npm run dev
   ```
   *The Express backend runs on `http://localhost:5000` and Vite React runs on `http://localhost:5173`.*

---

## 👥 Role-Based Access Credentials
For initial verification, registers the first account as **Admin**. You can create other users via the **Team** page.
Default test credentials for quick seeding (run register or check details):
- **Admin Role**: System-wide dashboard metrics, user directory controls, all leads, settings.
- **Manager Role**: Team leads list, agent directory, pipeline reports, lead assignments.
- **Agent Role**: Restricted to view/edit assigned leads, add comments, handle reminders.

---

## 📡 REST API Documentation

### Auth Endpoints (`/api/auth`)
- `POST /register`: Registers new user. Returns tokens and user object. (The first user in the DB is auto-assigned `Admin`).
- `POST /login`: Verifies user. Returns tokens and user object.
- `POST /refresh`: Requests new Access Token using Refresh Token.
- `POST /logout`: Invalidates session and clears cookie.
- `POST /forgot-password`: Generates reset token and dispatches reset URL.
- `POST /reset-password`: Resets password using valid token.

### Leads Endpoints (`/api/leads`)
- `GET /`: Lists leads with pagination, search, status/assignee filters. (Restricted: Agents see only assigned leads).
- `GET /:id`: Fetches a single lead.
- `GET /:id/activity`: Fetches audit log trail.
- `POST /`: Creates a lead (calculates score and runs escalations).
- `PUT /:id`: Edits a lead.
- `DELETE /:id`: Deletes lead (cascade deletes comments/reminders). (Restricted to Admin/Manager).
- `POST /import`: Bulk imports leads via CSV. (Restricted to Admin/Manager).
- `GET /export`: Download leads as CSV. (Restricted to Admin/Manager).

### Users Endpoints (`/api/users`)
- `GET /`: Returns list of all users. (Restricted to Admin/Manager).
- `GET /profile`: Returns logged-in profile.
- `PUT /profile`: Edits profile (supports avatar upload).
- `PUT /:id`: Edits user details/role. (Restricted to Admin).
- `DELETE /:id`: Deletes user. (Restricted to Admin).

### Comments Endpoints (`/api/comments`)
- `GET /:leadId`: Returns comment thread.
- `POST /`: Adds comment (handles mentions e.g., `["userId1"]` -> socket alerts).
- `DELETE /:id`: Deletes comment. (Comment Owner/Admin only).

### Reminders Endpoints (`/api/reminders`)
- `GET /`: Returns incomplete reminders. (Restricted: Agents see own).
- `POST /`: Creates reminder.
- `PUT /:id`: Toggles completion status / edits reminder.
- `DELETE /:id`: Deletes reminder.

### Notifications Endpoints (`/api/notifications`)
- `GET /`: Returns notifications list (last 50 alerts).
- `PUT /read-all`: Marks all notifications as read.
- `PUT /:id/read`: Marks a single notification as read.

---

## 📡 Socket.io events
- `join` (`userId`): Clients join room matching their User ID.
- `notification`: Backend emits notification payloads to targeted rooms.

---

## 🛡️ Security Features
- **Helmet**: Secures HTTP headers.
- **CORS**: Configured credentials and white-listed origin.
- **Express-Rate-Limit**: Limits brute-force APIs to 200 requests per 15 minutes.
- **Bcrypt.js**: 10-rounds salt hashing for user passwords.
- **JWT**: Dual access-refresh tokens verification checks.

---

## 🛠️ Testing & Verification
A verification script is included in the backend folder.
Ensure MongoDB is running locally, then execute:
```bash
cd backend
node scratch/verify_api.js
```
*Outputs verification test results, confirms DB seeding, checks lead transitions to Hot, verifies auto-reassignment to Manager, check reminder creation, database notification insert, and prints the simulated Ethereal preview link.*

---

## ☁️ Deployment Instructions

### Backend (Render)
1. Deploy as a **Web Service** on Render.
2. Bind environment variables matching `backend/.env.example` (set `NODE_ENV=production`, configure `MONGO_URI` to MongoDB Atlas, and provide JWT keys).
3. Set Build Command: `npm install`
4. Set Start Command: `node server.js`

### Frontend (Vercel)
1. Deploy as a **Vite Project** on Vercel.
2. Add Environment Variables:
   - `VITE_API_URL` (URL of Render backend service + `/api`)
   - `VITE_SOCKET_URL` (URL of Render backend service)
3. Set Build Command: `npm run build`
4. Set Output Directory: `dist`
