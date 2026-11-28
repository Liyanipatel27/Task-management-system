# Project Process Documentation

## Overview
The **TMS (Task Management System) & Meeting Scheduler** is a full‑stack, role‑based platform designed to streamline internal operations, automate task assignment, monitor project progress, and provide an integrated meeting scheduler without relying on third‑party services.

---

## Core Functionalities
1. **Role‑Based Access Control (RBAC)**
   - Admin, Manager, and Employee roles.
   - Custom middleware enforces permissions for API routes and UI components.
2. **Task & Project Management**
   - Kanban/Grid UI for creating, assigning, tracking, and completing tasks.
   - Dynamic filtering based on user role and project status.
3. **Meeting Scheduler**
   - Scans MySQL participant entries to avoid double‑booking.
   - Generates unique virtual meeting room URLs.
4. **Notifications Engine**
   - Real‑time alerts for task updates, meeting invites, and system events.
5. **Reporting & Analytics**
   - Dashboard widgets display project health, upcoming meetings, and overdue tasks.
6. **Error Logging & Crash Reporting**
   - Structured logs (`crashlog.txt`, `full_error.log`, etc.) for backend debugging.

---

## Technology Stack
| Layer | Technology | Details |
|-------|------------|---------|
| **Frontend** | React (Vite) | Modern component‑based UI, fast HMR development server |
| | Tailwind CSS v3 | Utility‑first styling for rapid design iteration |
| | React Router DOM | Client‑side routing for SPA navigation |
| **Backend** | Node.js (Express.js) | RESTful API server handling business logic |
| | MySQL | Relational database storing users, tasks, meetings, and logs |
| | JWT & Bcrypt | Secure authentication and password hashing |
| **Dev Tools** | ESLint & Prettier | Code quality and formatting |
| | Nodemon | Automatic server reload during development |
| **Deployment** | npm scripts (`npm run dev`, `npm start`) | Local development and production start commands |

---

## Directory Structure (High‑Level)
```
root/
├─ backend/                # Express server and business logic
│   ├─ src/                # Controllers, models, middleware
│   ├─ scripts/            # DB migration & utility scripts
│   ├─ server.js           # Entry point
│   └─ package.json
├─ frontend/               # React client
│   ├─ src/                # Components, pages, routes
│   ├─ index.html          # HTML entry point
│   └─ vite.config.js
├─ docs/                   # Documentation (this file lives here)
├─ .gitignore
└─ README.md               # Project overview
```

---

## Key Backend Components
- **Models** (`backend/src/models/`): Define data structures for Users, Tasks, Meetings, etc.
- **Controllers** (`backend/src/controllers/`): Handle request‑response cycles, e.g., `comment.controller.js` for comment CRUD.
- **Middleware** (`backend/src/middleware/`):
  - `roleMiddleware.js` – Enforces RBAC.
  - Authentication middleware – Verifies JWT tokens.
- **Utility Scripts** (`backend/scripts/`): Database creation (`create-db.js`), schema migrations, data seeding, and cleanup utilities.

---

## Key Frontend Components
- **Common UI** (`frontend/src/components/common/`): Reusable components like `SearchableSelect.jsx`.
- **Pages** (`frontend/src/pages/`): Dashboard, Task Board, Meeting Scheduler.
- **Routing** (`frontend/src/App.jsx`): Defines protected routes based on user role.
- **State Management**: Local component state with React hooks; can be extended to Redux if needed.

---

## Development Workflow
1. **Install dependencies**
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. **Run backend**
   ```bash
   cd backend && npm run dev   # uses nodemon
   ```
3. **Run frontend**
   ```bash
   cd frontend && npm run dev   # Vite dev server
   ```
4. **Database Setup**
   - Execute `backend/scripts/create-db.js` to create the MySQL schema.
   - Run migration scripts in `backend/scripts/` as needed.

---

## Logging & Monitoring
- **Backend logs** are written to files in `backend/` (e.g., `crashlog.txt`, `error_log.txt`).
- **Frontend console** captures API errors and displays toast notifications.

---

## Future Enhancements (Suggested)
- Add unit & integration tests (Jest, Supertest).
- Implement real‑time updates via WebSockets (Socket.io).
- Migrate styling to a design system with dark mode and glassmorphism for a premium UI.
- Containerize with Docker for easier deployment.

---

*This document provides a concise yet comprehensive view of the project's functionality, technology usage, and architecture.*
