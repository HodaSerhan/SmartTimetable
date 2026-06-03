# 📅 SmartTimetable — Constraint-Based Scheduling System

**Project by:** Omri Sarhan  
**College:** Atid Yarka — Software Engineering, Grade 14  
**Supervisor:** Rami Yassin  

---

## 🏗️ Project Structure

```
smarttimetable/
├── BACKEND/      — Node.js + Express API + Scheduling Engine
└── FRONTEND/     — Angular Web Application
```

---

## ⚙️ Prerequisites

- Node.js v18+
- MySQL 8.0+
- Angular CLI: `npm install -g @angular/cli`

---

## 🗄️ Step 1 — Setup Database

1. Open MySQL Workbench or terminal
2. Run the schema file:
   ```bash
   mysql -u root -p < BACKEND/src/db/schema.sql
   ```
   This creates the database `smarttimetabledb` with all tables and sample data.

---

## 🚀 Step 2 — Start Backend

```bash
cd BACKEND
npm install
```

Edit `.env` if needed (DB password, email credentials).

```bash
npm run dev        # development (with auto-reload)
# or
npm start          # production
```

Backend runs on: **http://localhost:3000**

Test it: http://localhost:3000/api/health

---

## 🌐 Step 3 — Start Frontend

```bash
cd FRONTEND
npm install
ng serve --proxy-config proxy.conf.json
```

Frontend runs on: **http://localhost:4200**

---

## 📧 Step 4 — Configure Email (optional)

In `BACKEND/.env`:
```
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_gmail_app_password
```

For Gmail, create an App Password at:  
https://myaccount.google.com/apppasswords

---

## 🔑 Default Login

| Username | Password  |
|----------|-----------|
| admin    | admin123  |

---

## 📡 API Endpoints

| Method | Endpoint                    | Description                        |
|--------|-----------------------------|------------------------------------|
| POST   | /api/auth/login             | Login, returns JWT token           |
| GET    | /api/timetable/:day         | Base timetable (0=Sun..5=Fri)      |
| GET    | /api/timetable/date/:date   | Generated schedule for a date      |
| POST   | /api/schedule/generate      | Run scheduling algorithm           |
| GET    | /api/absences/:date         | Get absences for a date            |
| POST   | /api/absences               | Add absent teacher(s)              |
| DELETE | /api/absences               | Remove an absence                  |
| GET    | /api/teachers               | All teachers + their subjects      |
| POST   | /api/email/send             | Send schedule emails to teachers   |

---

## 🧠 Scheduling Algorithm

The engine uses **Bipartite Matching with Constraint Filtering**:

1. Load base timetable for the day
2. Identify affected lessons (absent teachers)
3. For each affected slot, find candidate substitute teachers who:
   - Are qualified for the subject
   - Are available (not already teaching in that period)
   - Are not absent that day
   - Have not exceeded daily hour limit
4. Sort slots by fewest candidates first (**Most-Constrained-First heuristic**)
5. Greedily assign the least-loaded available teacher to each slot
6. Mark unresolvable slots as cancelled
7. Save and return result

**Hard Constraints:**
- No teacher in 2 places at once
- Teacher must be qualified for subject
- Absent teachers excluded

**Soft Constraints (scored):**
- Balance workload among substitutes
- Prefer teachers with lighter overall schedule

---

## 📁 File Reference

```
BACKEND/
├── .env                         ← DB + email config
├── package.json
└── src/
    ├── server.js                ← Express app entry point
    ├── db/
    │   ├── pool.js              ← MySQL connection pool
    │   └── schema.sql           ← DB schema + seed data
    ├── scheduler/
    │   └── engine.js            ← ⭐ Core scheduling algorithm
    ├── routes/
    │   ├── auth.js              ← Login / JWT
    │   ├── timetable.js         ← GET timetable
    │   ├── schedule.js          ← POST generate
    │   ├── absences.js          ← Absence CRUD
    │   ├── teachers.js          ← Teacher list
    │   └── email.js             ← Send emails
    ├── services/
    │   └── emailService.js      ← Nodemailer HTML emails
    └── middleware/
        └── auth.js              ← JWT verification

FRONTEND/
├── angular.json
├── proxy.conf.json              ← Proxy /api → backend
├── tsconfig.json
└── src/
    ├── index.html
    ├── main.ts
    └── app/
        ├── app.module.ts
        ├── app.component.ts     ← Main logic
        ├── app.component.html   ← Timetable UI
        └── services/
            └── timetable.service.ts
```

---

## 🎓 Academic Info

- **Problem domain:** NP-Hard scheduling (CSP / Bipartite Matching)
- **Algorithm:** Greedy Most-Constrained-First with constraint propagation
- **Technologies:** Angular 17, Node.js, Express, MySQL, Nodemailer, JWT
- **Reference:** Omri Sarhan — Final Project Proposal 2025-2026
