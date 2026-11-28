# Task Management & Meeting Scheduler System

## Description
A full-stack, role-based platform designed to streamline internal operations. Automatically manages assigning tasks, monitoring project progress, tracking participant overlap, and providing virtual meeting rooms without relying on paid third-party vendors.

## Tech Stack
- **Frontend**: React (Vite), Tailwind CSS v3, React Router DOM
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Security**: JWT (JSON Web Tokens), Bcrypt password hashing

## Core Features
1. **Role-Based Access Control**: Defined Admin, Manager, and Employee environments via custom middleware.
2. **Projects & Tasks Execution**: Kanban/Grid UI to assign, track, and conclude tasks dynamically filtered by role.
3. **In-Built Meeting Scheduler**: Scans participant's existing MySQL entries to prevent time-conflicts (double-booking). Generates customized room URLs natively.
4. **Notifications Engine**: Tracks internal system actions (like meeting invites) bridging to user dashboards.
"# Task-management-system" 
