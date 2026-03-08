# Gradiora Quick Start Guide

This guide provides step-by-step instructions to set up and run the Gradiora Student Support System on your local machine.

## Prerequisites

Ensure you have the following installed on your system:

- **Git** (for cloning the repository)
- **Node.js** (v20 or higher) & **npm** (for the frontend)
- **Python** (v3.11 or higher) (for the backend)
- **PostgreSQL** (v16 or higher) (if running the database locally)
- **Docker & Docker Compose** (highly recommended for the easiest setup)

---

## 1. Clone the Repository

Open your terminal or command prompt and run:

```bash
git clone https://github.com/your-org/gradiora.git
cd gradiora
```

*(Note: If you already have the repository on your machine, just navigate to the `gradiora` directory.)*

---

## 2. Environment Configuration

Before starting the application, you need to set up the environment variables.

1. In the root directory of the project, copy the example environment file:
   
   **Linux/macOS:**
   ```bash
   cp .env.example .env
   ```
   **Windows (Command Prompt):**
   ```cmd
   copy .env.example .env
   ```

2. Open the newly created `.env` file in a text editor. 
3. The default values in `.env` are pre-configured for local Docker development. If you are running PostgreSQL locally (without Docker), update the `DATABASE_URL` with your local PostgreSQL credentials.

---

## 3. Running the Application (Choose Option A or Option B)

### Option A: Using Docker (Recommended & Easiest)

Using Docker ensures that the database, backend, and frontend are all configured correctly with consistent environments.

1. Ensure Docker Desktop is running.
2. From the root `gradiora` directory, run:
   ```bash
   docker compose up --build
   ```
3. Wait for the containers to build and start. The initial build might take a few minutes.
4. Once running, you can access the application at:
   - **Frontend Application:** [http://localhost:3000](http://localhost:3000)
   - **Backend API Documentation (Swagger UI):** [http://localhost:8000/api/docs](http://localhost:8000/api/docs)
   - **Backend API Health Check:** [http://localhost:8000/api/health](http://localhost:8000/api/health)

To stop the application, press `Ctrl+C` in the terminal, or run:
```bash
docker compose down
```

---

### Option B: Running Locally (Without Docker)

If you prefer to run the services individually without Docker, follow these steps.

#### Step B1: Start PostgreSQL Database
1. Ensure your local PostgreSQL server is running.
2. Create a new database named `gradiora`.
3. Create a user named `gradiora` with the password `gradiora_dev_pass` and grant privileges to the `gradiora` database.
4. (Optional) If you use different credentials, remember to update the `DATABASE_URL` in your `.env` file.

#### Step B2: Start the Backend (FastAPI)

1. Open a terminal and navigate to the `backend` directory:
   ```bash
   cd gradiora/backend
   ```
2. Create and activate a Python virtual environment:
   
   **Windows:**
   ```cmd
   python -m venv venv
   venv\Scripts\activate
   ```
   **Linux/macOS:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install the required Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Run database migrations to set up the tables:
   ```bash
   alembic upgrade head
   ```
5. (Optional) Seed the database with sample data:
   ```bash
   python seed_data.py
   ```
6. Start the backend development server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
   The backend API is now running at `http://localhost:8000`. Leave this terminal open.

#### Step B3: Start the Frontend (Next.js)

1. Open a **new** terminal and navigate to the `frontend` directory:
   ```bash
   cd gradiora/frontend
   ```
2. Install the necessary Node.js dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js development server:
   ```bash
   npm run dev
   ```
4. The frontend is now accessible at [http://localhost:3000](http://localhost:3000).

---

## 4. Default Login Credentials (If using seeded data)

If you ran the `seed_data.py` script or are using the default test database, you can log in using the following test accounts:

- **Admin/Counselor:**
  - Email: `admin@gradiora.edu`
  - Password: `password123`
- **Faculty:**
  - Email: `faculty@gradiora.edu`
  - Password: `password123`
- **Student:**
  - Email: `student.demo@example.edu`
  - Password: `password123`

*(Note: Actual seeded emails may vary slightly depending on the exact contents of `seed_data.py`. Check the script or database if the exact emails differ.)*

---

## Troubleshooting Guide

- **Docker Build Fails / Ports are in use:**
  Ensure ports `3000` (frontend), `8000` (backend), and `5432` (database) are not already being used by other applications on your system.
  
- **Database Connection Errors (Local Setup):**
  Ensure the `DATABASE_URL` in your `.env` file correctly points to your running PostgreSQL instance. The async URL format is:
  `postgresql+asyncpg://user:password@localhost:5432/dbname`
  
- **API CORS Errors / Frontend Cannot Connect:**
  Ensure the frontend's `.env.local` or environment variable `NEXT_PUBLIC_API_URL` points to `http://localhost:8000/api/v1`. This is configured automatically when using Docker.

- **Missing Modules / Dependency Errors:**
  - **Backend:** Ensure the virtual environment is activated before running `pip install` or `uvicorn`.
  - **Frontend:** Try deleting the `node_modules` folder and `.next` folder, then run `npm install` again.

---

Need further help? Please refer to the [README.md](./README.md) or open an issue in the repository.
