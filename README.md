# Vehicle Rental Management System

A full-stack web application designed to manage vehicle rentals, reservations, payments, customer verification, vehicle returns and maintenance operations.

## 1. Project Overview

The Vehicle Rental Management System allows customers to browse available vehicles and submit rental requests. Admin and Staff users can manage vehicles, bookings, customer verification, payments, returns and maintenance activities.

The system is developed using a Modular Monolithic Architecture with a React frontend, Node.js backend and MongoDB database.

## 2. Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- Fetch API

### Backend
- Node.js
- Express.js
- Mongoose
- MongoDB

### Authentication & Security
- JSON Web Token (JWT)
- bcrypt
- Role-Based Access Control

### Development & DevOps
- Git and GitHub
- Docker
- Docker Compose
- GitHub Actions
- ESLint
- Jest
- Supertest

## 3. User Roles

The system supports three user roles:

- **Admin:** Manages system operations and users.
- **Staff:** Handles assigned rental operations.
- **Customer:** Browses vehicles and manages rental requests.

## 4. Main System Modules

1. Authentication and User Management
2. Vehicle Management
3. Booking Management
4. Payment Management
5. Verification and Returns/Inspections
6. Maintenance and Notifications/Tracking Support

*Note: Module allocation is proposed and pending team confirmation.*

## 5. Project Structure

```text
vehicle-rental-management-system/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   │   └── api.js
│   │   └── App.jsx
│   ├── public/
│   ├── Dockerfile
│   ├── .env
│   └── package.json
│
├── docs/
│   ├── database-design.md
│   ├── api-contracts.md
│   └── team-allocation.md
│
├── docker-compose.yml
├── .env
├── .gitignore
└── README.md
```

## 6. Prerequisites

Install the following tools:

- Node.js (version 22)
- npm
- Git
- Docker Desktop
- GitHub account

## 7. Installation and Setup

### Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd vehicle-rental-management-system
```

### Backend setup

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder using `.env.example` as a reference.

For local development without Docker, configure:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/vehicle_rental_db
JWT_SECRET=your_local_secret
```

Start the backend:

```bash
npm run dev
```

### Frontend setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

## 8. Frontend–Backend API Connection

The frontend communicates with the backend using the Fetch API.

The shared API service is located at:

`frontend/src/services/api.js`

Example usage:

```javascript
import { apiRequest } from './services/api';

const data = await apiRequest('/health');
```

The API base URL is configured using the frontend environment variable:

```env
VITE_API_URL=http://localhost:5000/api
```

This allows frontend modules to reuse the same API service instead of repeatedly hardcoding backend URLs.

**Important:** Variables prefixed with `VITE_` are exposed to the browser. Never store JWT secrets, database credentials or other sensitive information in frontend environment variables.

## 9. Running with Docker

Make sure Docker Desktop is running.

Create a root `.env` file with:

```env
JWT_SECRET=your_random_secret
```

From the project root, execute:

```bash
docker compose up --build -d
```

To check running containers:

```bash
docker compose ps
```

To view backend logs:

```bash
docker compose logs -f backend
```

To stop the containers:

```bash
docker compose down
```

**Important:**
- Docker Compose configures the backend to connect to MongoDB using the Docker service hostname.
- Do not replace the Docker MongoDB connection URL with `localhost`.
- The root `.env` file must not be committed to Git.
- Avoid running local development servers and Docker services simultaneously on the same ports.
- Do not use `docker compose down -v` unless you intentionally want to delete the database volume and its data.

## 10. Application URLs

| Service | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend Health Check | http://localhost:5000/api/health |
| MongoDB | localhost:27017 |

## 11. Testing and Code Quality

### Backend

```bash
cd backend
npm run lint
npm test
```

### Frontend

```bash
cd frontend
npm run lint
npm run build
```

GitHub Actions automatically checks backend linting, backend tests and frontend linting/builds when code is pushed or a Pull Request is created against the configured branches.

## 12. Git Workflow

The project follows a branch-based development workflow.

- `main` – Stable project branch.
- `dev` – Integration and development branch.
- `feature/*` – Individual module development branches.

### Development workflow

1. Work on the assigned feature branch.
2. Keep the feature branch updated with the integration branch when necessary.
3. Implement the assigned module.
4. Run lint and tests.
5. Commit and push changes.
6. Create a Pull Request targeting `dev`.
7. Review and merge after approval and successful CI checks.

Example:

```bash
git switch dev
git pull origin dev
git switch -c feature/vehicle-management
```

## 13. Project Status

**Completed shared foundation:**
- Backend foundation setup completed.
- Frontend foundation setup completed.
- MongoDB connection configured.
- Docker Compose environment configured and tested.
- Git branching workflow established.
- GitHub Actions CI pipeline configured and passing.
- Jest and Supertest configured.
- ESLint configured.
- Shared database design draft prepared.
- Shared API contracts draft prepared.
- Frontend–Backend API connection tested successfully.

**Next stage:**
- Individual module development.
- Module integration through Pull Requests.
- Integration and system testing.

## 14. Documentation

Project documentation is maintained in the `docs/` directory.

This includes:
- Project requirements
- System Requirements Specification
- Database design
- API contracts
- Team module allocation
- Testing documentation

## 15. Security Guidelines

- Never commit `.env` files.
- Never expose database credentials or JWT secrets.
- Store passwords as hashes.
- Validate all incoming backend requests.
- Apply role-based access control to protected endpoints.
- Protect customer information and verification documents.
- Use environment variables for sensitive configuration.

---

**Project:** Vehicle Rental Management System  
**Architecture:** Modular Monolith  
**Status:** Shared foundation completed – Module development next.