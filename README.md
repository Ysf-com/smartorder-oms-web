# SmartOrder OMS

Order Management System for **PT QA'OS Kreasi Indonesia**, organized as a monorepo with a Node.js/Express backend and a React (Vite) frontend.

## Prerequisites

Before setting up or running the project locally, make sure you have:

* **Node.js & npm** installed on your machine
* **PostgreSQL** installed and running locally
* **Git** installed for cloning and version control
* **Database credentials** (host, port, database name, username, and password) matching your backend `.env` configuration

## Steps to Use the Project

### 1. Set Up and Run the Backend

1. Open a terminal, go to the `backend` folder, and install dependencies:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your PostgreSQL and server settings (default backend port: `5000`):
   ```bash
   cp .env.example .env
   ```
3. Create the database, apply migrations, and seed the initial data:
   ```bash
   npm run db:create
   npm run migrate:up
   npm run db:seed
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```

### 2. Set Up and Run the Frontend

1. Open a second terminal, go to the `frontend` folder, and install dependencies:
   ```bash
   cd frontend
   npm install
   ```
2. Copy `.env.example` to `.env` and set your backend API URL (for example, `VITE_API_URL=http://localhost:5000`):
   ```bash
   cp .env.example .env
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```

### 3. Feature Development

* **Backend:** Add your Express server entry point (`src/server.js`), routes, controllers, etc
* **Frontend:** Build the order forms, management views, and API calls connecting to the backend