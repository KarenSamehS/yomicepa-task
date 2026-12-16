# Task Manager

Full-stack task manager: NestJS + Prisma + MySQL backend, React + TypeScript + MUI frontend.

> Work in progress. Full setup instructions, API docs and design decisions will be added as the project is built.

## Prerequisites

- Node.js 26 (see `.nvmrc`; this is the version the project is developed and tested with)
- Docker with Docker Compose (for the MySQL database)

## Start the database

```bash
docker compose up -d
```

MySQL 8.4 listens on `127.0.0.1:3307` (not the usual 3306, so it doesn't clash with a locally installed MySQL). To change the port or credentials, copy `.env.example` to `.env` and edit it before the first start.
