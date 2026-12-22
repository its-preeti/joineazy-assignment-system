# Joineazy – Assignment Management System

A full-stack assignment management platform built to simplify assignment distribution, student group management, submission tracking, and academic progress monitoring.

## Overview

Joineazy provides separate dashboards for students and administrators.

Students can create groups, add members, view assigned work through OneDrive links, confirm assignment submissions, and track group progress.

Administrators can create and manage assignments, assign work to selected groups or all groups, monitor submissions, and view overall performance analytics.

## Features

### Student

- Student registration and secure login.
- JWT-based authentication.
- Create groups with up to 5 members, including the creator.
- Add registered students using their email addresses.
- View groups and assigned assignments.
- Open assignment resources through OneDrive links.
- Confirm assignment submission.
- View submission history and group progress.

### Admin

- Secure admin login.
- Create, edit, and delete assignments.
- Assign assignments to all groups or selected groups.
- View all assignments and groups.
- Monitor student submission confirmations.
- View total students, groups, assignments, submissions, and pending work.
- Monitor group-wise assignment performance.

## Technology Stack

| Layer             | Technologies                       |
| ----------------- | ---------------------------------- |
| Frontend          | React.js, JavaScript, Tailwind CSS |
| Backend           | Node.js, Express.js                |
| Database          | PostgreSQL                         |
| Authentication    | JWT, bcryptjs                      |
| API Communication | Axios, REST APIs                   |
| Containerization  | Docker, Docker Compose             |
| Development Tools | VS Code, Postman, Git, GitHub      |

## Project Structure

```text
joineazy-assignment-system/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── server.js
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── docker/
│   └── .env
│
├── docker-compose.yml
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- Docker Desktop
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd joineazy-assignment-system
```

### 2. Start Backend and PostgreSQL with Docker

Configure the required database and JWT environment variables in the appropriate environment files.

Do not commit actual passwords, JWT secrets, or `.env` files to GitHub.

Run:

```bash
docker compose up -d --build
```

Check running containers:

```bash
docker compose ps
```

### 3. Verify Backend

Open:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "message": "Database connected successfully!"
}
```

### 4. Start Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend URL displayed by Vite, normally:

```text
http://localhost:5173
```

## Environment Variables

Configure the backend environment variables in `backend/.env`.

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=joineazy_db
DB_USER=postgres
DB_PASSWORD=YOUR_DATABASE_PASSWORD
JWT_SECRET=YOUR_SECRET_KEY
```

For Docker, the backend connects to the PostgreSQL service using the Docker service hostname and internal database port. Configure the Docker environment accordingly.

Never publish real credentials.

## API Documentation

Base URL:

```text
http://localhost:5000/api
```

Protected endpoints require a JWT token:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Authentication

| Method | Endpoint         | Description        |
| ------ | ---------------- | ------------------ |
| POST   | `/auth/register` | Register a student |
| POST   | `/auth/login`    | Login              |

Registration request:

```json
{
  "name": "Student Name",
  "email": "student@example.com",
  "password": "password123"
}
```

Login request:

```json
{
  "email": "student@example.com",
  "password": "password123"
}
```

### Groups

| Method | Endpoint                    | Access                |
| ------ | --------------------------- | --------------------- |
| POST   | `/groups`                   | Authenticated student |
| GET    | `/groups/my-groups`         | Authenticated student |
| GET    | `/groups/all`               | Admin                 |
| POST   | `/groups/:groupId/members`  | Group creator         |
| GET    | `/groups/:groupId/progress` | Group member          |
| DELETE | `/groups/:groupId`          | Group creator / Admin |

Create group request:

```json
{
  "group_name": "Team Alpha",
  "member_emails": ["member1@example.com", "member2@example.com"]
}
```

Add member request:

```json
{
  "email": "student@example.com"
}
```

### Assignments

| Method | Endpoint           | Access                |
| ------ | ------------------ | --------------------- |
| GET    | `/assignments`     | Authenticated student |
| GET    | `/assignments/all` | Admin                 |
| POST   | `/assignments`     | Admin                 |
| PUT    | `/assignments/:id` | Admin                 |
| DELETE | `/assignments/:id` | Admin                 |

Create assignment request:

```json
{
  "title": "React Assignment",
  "description": "Complete the assigned React task.",
  "due_date": "2026-12-30",
  "onedrive_link": "https://example.com/assignment",
  "group_ids": [1, 2],
  "assign_to_all": false
}
```

To assign an assignment to every group:

```json
{
  "title": "Common Assignment",
  "description": "Complete the task.",
  "due_date": "2026-12-30",
  "onedrive_link": "https://example.com/assignment",
  "assign_to_all": true
}
```

### Submissions

| Method | Endpoint               | Access                     |
| ------ | ---------------------- | -------------------------- |
| POST   | `/submissions/confirm` | Authenticated group member |
| GET    | `/submissions/my`      | Authenticated student      |
| GET    | `/submissions/all`     | Admin                      |

Submission confirmation request:

```json
{
  "assignment_id": 1,
  "group_id": 1,
  "confirmation": true
}
```

The system verifies group membership and assignment allocation before saving the submission confirmation.

### Analytics

| Method | Endpoint     | Access |
| ------ | ------------ | ------ |
| GET    | `/analytics` | Admin  |

The analytics endpoint provides:

- Total students.
- Total groups.
- Total assignments.
- Total assigned assignments.
- Submitted and pending counts.
- Group-wise assignment performance.

## Database

The application uses PostgreSQL.

Main database tables:

- `users`
- `groups`
- `group_members`
- `assignments`
- `assigned_groups`
- `submissions`

The database supports student accounts, group membership, assignment allocation, and submission tracking.

## Docker

Docker Compose is used to run the backend and PostgreSQL database in containers.

Useful commands:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f backend
docker compose logs -f db
docker compose down
```

To stop containers without deleting the database volume, use:

```bash
docker compose down
```

## Security

- Passwords are hashed using bcryptjs.
- JWT authentication protects private API routes.
- Role-based authorization separates student and admin operations.
- Environment variables are used for sensitive configuration.
- Group membership is verified before submission confirmation.

## Deployment

Deployment links will be added after hosting:

## Deployment

- **Live Frontend:** https://joineazy-assignment-system-theta.vercel.app
- **Backend API:** https://joineazy-assignment-system-klal.onrender.com
- **Backend Health Check:** https://joineazy-assignment-system-klal.onrender.com/api/health
- **GitHub Repository:** https://github.com/its-preeti/joineazy-assignment-system
- **Demo Video:** Coming soon.

## Author

Developed as a Full Stack Assignment Management System project using React.js, Node.js, Express.js, PostgreSQL, and Docker.

---

**Joineazy – Simplifying Assignment Management and Progress Tracking.**
