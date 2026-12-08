# Makerspace

Makerspace is a web application for managing a makerspace's day-to-day operations, including inventory, member access, resource requests, projects, events, maintenance, procurement, and reports.

## Tech stack

- Next.js and React
- TypeScript
- PostgreSQL
- Tailwind CSS

## Getting started

### Prerequisites

- Node.js and npm
- PostgreSQL, either locally or through a hosted provider

### Setup

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Create a local environment file from the example:

   ```bash
   cp .env.example .env.local
   ```

3. Set `DATABASE_URL` to your PostgreSQL connection string and `SESSION_SECRET` to a secure secret of at least 32 characters in `.env.local`.

   To start the included local PostgreSQL service with Docker Compose, run:

   ```bash
   docker compose up -d postgres
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

Visit [http://localhost:3000](http://localhost:3000).

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run scroll:audit` | Run the scroll audit script |
