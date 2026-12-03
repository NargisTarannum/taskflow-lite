# TaskFlow Lite

A simple task management app built with React and Express, backed by MongoDB Atlas. It is also a worked example of an AI-assisted, Jira-driven development workflow: every feature starts as a Jira issue and ends as a reviewed GitHub pull request.

## Overview and objectives

**Goal:** let a user create tasks and see them in a list, with each task carrying a title, description, status and priority.

**Objectives**

- Provide a small, readable full-stack codebase (JavaScript only, no TypeScript).
- Store tasks in MongoDB Atlas using Mongoose.
- Expose a REST API for fetching and creating tasks.
- Provide a React UI to add tasks and display them with their status and priority.
- Demonstrate a controlled workflow where Claude Code implements Jira issues one at a time and every change is reviewed by a human before it is merged.

**Task fields**

| Field         | Type   | Notes                                                    |
| ------------- | ------ | -------------------------------------------------------- |
| `title`       | String | Required                                                 |
| `description` | String | Optional                                                 |
| `status`      | String | `To Do` (default), `In Progress`, `Done`                 |
| `priority`    | String | `Low`, `Medium` (default), `High`                        |
| `createdAt`   | Date   | Defaults to the time of creation                         |

## Technologies used

- **Frontend:** React 18 with Vite, plain CSS
- **Backend:** Node.js and Express
- **Database:** MongoDB Atlas with Mongoose
- **Language:** JavaScript (ES modules)
- **Project tracking:** Jira (project key `TFL`)
- **Source control and review:** Git and GitHub, pull requests via the GitHub CLI (`gh`)
- **AI assistant:** Claude Code, connected to Jira through the Atlassian MCP server

## Project structure

```
taskflow-lite/
├── client/   # React app (http://localhost:5173)
└── server/   # Express API (http://localhost:5000)
```

## Jira-to-GitHub automation workflow

Work is tracked in the Jira project **TFL**. Claude Code reads the issues and implements them under the rules in `CLAUDE.md`.

1. **Plan.** Issues are created in Jira with a summary, description and priority.
2. **Queue.** Claude Code reads every `To Do` issue and proposes an execution order: priority first (Highest, High, Medium, Low, Lowest), then oldest first. A human approves the queue before any work starts.
3. **Branch.** For each issue, in order and one at a time, a separate feature branch is created. The branch name includes the issue key, for example `TFL-1-create-task-model`.
4. **Implement.** Only the requirements of the current issue are implemented.
5. **Check.** Relevant checks are run (see [Checks](#checks)). Failures are never ignored.
6. **Pull request.** The branch is pushed and a pull request is opened with `gh`. The PR title includes the issue key, for example `TFL-1: Create Task Model`.
7. **Update Jira.** Only after the checks pass and the PR exists, a comment with the PR link and a short summary is added to the issue and its status is set to **In Progress**.
8. **Review.** A human reviews the PR and merges it.

**Guardrails**

- Nothing is pushed directly to `main`.
- Pull requests are never merged automatically.
- Issues are never marked **Done** without human approval.
- Secrets, passwords and tokens are never printed, committed or put in Jira or PRs.
- If an issue is blocked, unclear or an unexpected problem appears, work stops and a human is asked.

## AI-assisted development with Claude Code

[Claude Code](https://claude.com/claude-code) is used as the developer for the Jira issues. It:

- reads issues from Jira through the Atlassian MCP server (read, create, comment and status changes);
- edits the code, runs the checks and creates branches, commits and PRs with Git and `gh`;
- follows the project instructions in `CLAUDE.md`, which holds the 14 workflow rules above.

Humans stay in control of approvals: the execution queue, the review and merge of every PR, and moving issues to Done.

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- A [MongoDB Atlas](https://www.mongodb.com/atlas) account and cluster (a free cluster is enough)
- Optional, for the automated workflow: [Claude Code](https://claude.com/claude-code), the [GitHub CLI](https://cli.github.com/) (`gh auth login`) and the Atlassian MCP server

## MongoDB Atlas and Mongoose setup

1. **Create a cluster** in MongoDB Atlas.
2. **Create a database user** (Database Access) with read and write access. Use a strong password.
3. **Allow your IP address** (Network Access). Connections from other addresses are refused.
4. **Get the connection string** (Connect, then Drivers). Use the format below and set the database name to `taskflow_lite`.
5. **Create `server/.env`** (copy `server/.env.example`) and set the values. This file is ignored by Git and must never be committed:

   ```env
   PORT=5000
   CLIENT_URL=http://localhost:5173
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/taskflow_lite?retryWrites=true&w=majority
   ```

   Replace `<username>`, `<password>` and `<cluster-host>` with your own values. If your password contains special characters (`@`, `/`, `?`, `#`, `:`, `%` or spaces), URL-encode them, for example `@` becomes `%40`.

6. **If the connection fails with `querySrv ECONNREFUSED`,** your network's DNS is refusing SRV lookups for `mongodb+srv://` addresses. Use the standard (non-SRV) connection string from Atlas instead, which lists the shard hosts directly:

   ```env
   MONGODB_URI=mongodb://<username>:<password>@<host-1>:27017,<host-2>:27017,<host-3>:27017/taskflow_lite?ssl=true&replicaSet=<replica-set>&authSource=admin&retryWrites=true&w=majority
   ```

   Write the key once on its line (`MONGODB_URI=mongodb://...`), without quotes or spaces.

Mongoose is the object mapper. The `Task` model is defined in `server/models/Task.js` and uses the fields in the table above.

## Installation and running locally

You need two terminals, one for each app.

### 1. Backend

```bash
cd server
npm install
npm run dev
```

Runs at http://localhost:5000. Health check: http://localhost:5000/api/health

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server proxies any request starting with `/api` to `http://localhost:5000` (see `client/vite.config.js`), so the React code calls `fetch('/api/...')` directly. The server also enables CORS for `CLIENT_URL`.

### Production build (frontend)

```bash
cd client
npm run build
```

### Checks

The project has no linter or test framework yet. The checks used for each change are:

- `npm run build` in `client/` (Vite production build)
- start the Express server and call `GET /api/health`
- verify the MongoDB connection (connect and ping, no writes)
- call the API with `curl`, including error cases

## REST API

| Method | Endpoint      | Description                          | Success response     | Error responses                            | Status                                  |
| ------ | ------------- | ------------------------------------ | -------------------- | ------------------------------------------ | --------------------------------------- |
| GET    | `/api/health` | Confirms the server is running       | `200` JSON status    | -                                          | Available                               |
| GET    | `/api/tasks`  | Returns all tasks, newest first      | `200` array of tasks | `500` unexpected server error              | In review (TFL-2)                       |
| POST   | `/api/tasks`  | Creates a task; `title` is required  | `201` created task   | `400` invalid input, `500` server error    | Planned (TFL-3)                         |

Example health response:

```json
{ "status": "ok", "message": "TaskFlow Lite server is running", "timestamp": "..." }
```

Example task:

```json
{
  "_id": "...",
  "title": "Write the README",
  "description": "Document the project",
  "status": "To Do",
  "priority": "Medium",
  "createdAt": "2026-01-01T10:00:00.000Z"
}
```

Update the Status column as the TFL issues are merged.

## Security

- Never commit `server/.env` or any credentials. `.env` files are listed in `.gitignore`; only `.env.example` is tracked.
- Use placeholder values in documentation and examples.
