# File Sharing App

A full-stack file sharing application built with **React** (frontend) and **Express + TypeScript** (backend).

> **Purpose**: This project is designed as a learning resource for university students. Every file contains comprehensive comments explaining what the code does, why it's structured that way, and how data flows through the system. Read the source code!

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER                              │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              React Frontend (port 5173)              │    │
│  │                                                     │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │    │
│  │  │FileUpload│  │ FileList │  │   FileItem (×N)  │  │    │
│  │  └─────┬────┘  └─────┬────┘  └──────┬───────────┘  │    │
│  │        └──────────────┴──────────────┘              │    │
│  │                       │                             │    │
│  │               services/api.ts                       │    │
│  │               (fetch calls)                         │    │
│  └───────────────────────┬─────────────────────────────┘    │
│                          │  HTTP requests (via Vite proxy)  │
└──────────────────────────┼──────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────┐
│              Express Backend (port 3000)                     │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │                    app.ts                              │  │
│  │           cors() → json() → routes                    │  │
│  └────────────────────┬───────────────────────────────────┘  │
│                       │                                      │
│  ┌────────────────────▼───────────────────────────────────┐  │
│  │              routes/files.ts                           │  │
│  │   POST /api/files            → upload + store metadata │  │
│  │   GET  /api/files            → list all files          │  │
│  │   GET  /api/files/:id/download → stream file to client │  │
│  │   DELETE /api/files/:id      → remove file + metadata  │  │
│  └───────────┬────────────────────────┬───────────────────┘  │
│              │                        │                      │
│  ┌───────────▼──────────┐  ┌──────────▼──────────────────┐  │
│  │ storage/fileStore.ts │  │   uploads/ directory         │  │
│  │ (in-memory array)    │  │   (actual files on disk)     │  │
│  └──────────────────────┘  └─────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

## How It Works

1. **User uploads a file** → React sends it as `FormData` via `POST /api/files`
2. **Multer middleware** intercepts the request, saves the file to disk with a UUID name
3. **Route handler** creates metadata (ID, name, size, date) and stores it in memory
4. **React fetches the updated list** via `GET /api/files` and re-renders the UI
5. **Download** creates an `<a>` tag pointing to `GET /api/files/:id/download` — the browser handles the rest
6. **Delete** calls `DELETE /api/files/:id`, which removes both the file and its metadata

## Prerequisites

- **Node.js** version 18 or higher ([download](https://nodejs.org/))
- **npm** (comes with Node.js)

Check your versions:
```bash
node --version   # Should be v18+
npm --version    # Should be v9+
```

## Setup

```bash
# 1. Install dependencies for both frontend and backend
npm run install:all

# 2. Start both servers (backend on 3000, frontend on 5173)
npm run dev
```

Or start them separately in two terminal windows:
```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

## API Endpoints

| Method | Endpoint | Description | Request Body | Response |
|--------|----------|-------------|-------------|----------|
| `POST` | `/api/files` | Upload a file | `multipart/form-data` with field `file` | `201` + file metadata JSON |
| `GET` | `/api/files` | List all files | — | `200` + array of file metadata |
| `GET` | `/api/files/:id/download` | Download a file | — | File binary with `Content-Disposition` header |
| `DELETE` | `/api/files/:id` | Delete a file | — | `200` + success message |

### Test with curl

```bash
# Upload a file
curl -F "file=@./path/to/your/file.pdf" http://localhost:3000/api/files

# List all files
curl http://localhost:3000/api/files

# Download a file (replace <id> with an actual ID from the list)
curl -OJ http://localhost:3000/api/files/<id>/download

# Delete a file
curl -X DELETE http://localhost:3000/api/files/<id>
```

## Project Structure

```
file-sharing-app/
├── package.json                     ← Root scripts (runs both projects)
├── .gitignore                       ← Files excluded from version control
├── README.md                        ← You are here
│
├── backend/                         ── Express + TypeScript API Server ──
│   ├── package.json                 ← Dependencies: express, multer, cors, uuid
│   ├── tsconfig.json                ← TypeScript config for Node.js
│   └── src/
│       ├── index.ts                 ← Entry point: starts server on port 3000
│       ├── app.ts                   ← Express app: middleware + route wiring
│       ├── routes/files.ts          ← REST API handlers (POST, GET, DELETE)
│       ├── storage/fileStore.ts     ← In-memory file metadata store
│       ├── middleware/upload.ts     ← Multer config for file upload handling
│       └── types/index.ts           ← TypeScript interfaces (FileMetadata)
│
└── frontend/                        ── React + Vite UI ──
    ├── package.json                 ← Dependencies: react, react-dom, vite
    ├── tsconfig.json                ← TypeScript config for React
    ├── vite.config.ts               ← Vite build tool + dev proxy config
    ├── index.html                   ← Single HTML page (SPA entry)
    └── src/
        ├── main.tsx                 ← React root: mounts App into the DOM
        ├── App.tsx                  ← Root component: state + layout
        ├── App.css                  ← All styles (CSS variables, flexbox, responsive)
        ├── vite-env.d.ts            ← Vite type declarations
        ├── types/index.ts           ← TypeScript interfaces (FileInfo)
        ├── services/api.ts          ← HTTP client: fetch wrappers for all API calls
        └── components/
            ├── FileUpload.tsx       ← Drag-and-drop + click-to-select upload
            ├── FileList.tsx         ← Renders list of files or empty state
            └── FileItem.tsx         ← Single file row: info + download/delete
```

## Key Concepts You'll Learn

Reading through this codebase, you'll encounter:

### Backend
- **REST API Design** — How HTTP methods (GET, POST, DELETE) map to CRUD operations
- **Express Middleware** — How request processing pipelines work (cors → json → routes)
- **File Uploads with Multer** — How browsers send files and how servers receive them
- **TypeScript Interfaces** — How to define data shapes for type safety
- **In-Memory Storage** — A simplified alternative to databases (and why you'd want a real database)

### Frontend
- **React Components** — How to break a UI into reusable, composable pieces
- **React Hooks** — `useState` for state management, `useEffect` for side effects, `useRef` for DOM access
- **Fetch API** — Making HTTP requests from the browser, handling responses and errors
- **HTML5 Drag and Drop** — How the browser's native drag-and-drop events work
- **CSS Layout** — Flexbox for component layout, CSS variables for theming, responsive design

### Full-Stack
- **Client-Server Communication** — How the frontend and backend exchange data via HTTP/JSON
- **CORS** — Why browsers block cross-origin requests and how to allow them
- **Dev Proxy** — How Vite forwards API requests to avoid CORS during development
- **Monorepo Structure** — Organizing multiple projects in a single repository

## Limitations

This is a learning project with intentional simplifications:

- **No database** — File metadata is stored in memory and lost when the server restarts
- **No authentication** — Anyone can upload, download, or delete files
- **No file validation** — Only file size is checked; any file type is accepted
- **Single server** — Not designed for multiple server instances or load balancing

## Technologies

| Technology | Version | Purpose |
|------------|---------|---------|
| Node.js | 18+ | JavaScript runtime for the backend |
| TypeScript | 5.x | Static typing for both frontend and backend |
| Express | 4.x | HTTP server framework |
| Multer | 1.x | File upload middleware for Express |
| React | 19.x | UI component library |
| Vite | 6.x | Frontend build tool and dev server |
