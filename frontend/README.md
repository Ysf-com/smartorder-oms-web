# SmartOrder OMS Frontend

React and Vite single-page application for SmartOrder OMS. For full project setup, database migrations, and backend configuration, see the [root README](../README.md).

## Local development

From this directory:

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_URL` in `.env` if the backend is not at `http://localhost:5000/api`.

## Scripts

```powershell
npm run dev
npm run lint
npm run build
npm run preview
```
