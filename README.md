# OpenLunk

OpenLunk is a full-stack networking and recruitment application where applicants and organizations can share posts, discover one another, exchange messages, and meet for online interviews. This repository is a compact source copy intended for local development and review. It contains fewer than 100 project files because installed dependencies, generated builds, uploaded files, and the local database are excluded. Those files are created when you install and run the project.

## What you can do

Applicants can create a portfolio profile with a biography, skills, experience level, resume link, social links, profile picture, and time zone. Their public posts can highlight projects, work updates, and media. They can browse company posts, like or bookmark items, comment, apply to job openings, and message organizations. Organizations have their own profiles and can publish job openings and updates, discover applicant portfolios, manage posts, review applications, and schedule interviews.

Both account types use ordinary text conversations. Messages appear in real time through Socket.io, with separate incoming and outgoing bubbles, timestamps, and date dividers. A company can start a conversation with an applicant from search or a profile. Interview invitations include a private room link and calendar links that open Google Calendar or Outlook event creation. Calendar links do not sync a connected calendar account automatically.

The company workspace summarizes active posts, applicants, unread messages, and upcoming interviews. Post cards show views, clicks, and applicant counts. Recruiters can move applications through Applied, Shortlisted, Interviewing, and Offer stages and save private notes. Post controls allow editing, drafting, publishing, archiving, closing, and reopening a job. Teammate invitations and multi-user organization permissions are not implemented yet.

## Requirements

Install Node.js 22 or newer and npm 10 or newer. The development database uses SQLite, so PostgreSQL and Docker are not needed to run this copy. A modern browser is required for the interface. Camera, microphone, and screen-sharing features require browser permission and a secure context; localhost counts as a secure context for development.

## Start locally

Open a terminal in this folder and run:

```powershell
npm install
npm run dev
```

The first command installs the root and workspace dependencies. The second creates the local environment file if necessary, syncs the SQLite schema, regenerates the Prisma client, seeds demonstration data, and starts the web and API servers. Open the web address printed in the terminal. The usual addresses are http://localhost:5173 for the web app and http://localhost:3001 for the API. If a port is occupied, the development launcher selects another available port and keeps the two services connected.

The demo sign-in buttons on the authentication page provide an Applicant account and a Company account. The seed command also prints their email addresses and shared development password. Demo accounts and posts are fictional and are meant for trying the interface. Do not use those credentials for a public deployment.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local web app and API together |
| `npm run build` | Compile shared types, API, and production web assets |
| `npm run typecheck` | Check TypeScript projects without producing a release |
| `npm run db:push` | Sync the Prisma schema to the local SQLite database |
| `npm run db:generate` | Regenerate the typed Prisma client |
| `npm run db:seed` | Add or refresh the fictional demo data |

The project folder will exceed 100 files after `npm install` because `node_modules` contains third-party packages. The under-100-file count applies to this clean source copy, not an installed development environment.

## Project layout

The root `package.json` is a convenience entry point. The application itself lives in `openlunk/`, which is an npm workspace. `openlunk/apps/web` contains the React, Vite, and Tailwind frontend. Pages for the feed, workspace, messages, profiles, post editor, interview scheduling, and interview room are in `apps/web/src/pages`. `openlunk/apps/api` contains the Express API, Prisma schema, authentication, uploads, and Socket.io handling. `openlunk/packages/shared` defines the TypeScript interfaces and event contracts used by both sides. Scripts under `openlunk/scripts` prepare the database and launch local services.

TypeScript strict mode is enabled throughout the workspaces. The API uses cookie-based sessions, role checks, and same-origin protection for writes. Prisma models cover users, profiles, posts, engagement, applications, conversations, messages, interview sessions, post views, and candidate notes. The local SQLite database is created under the API Prisma directory and is deliberately absent from this source copy.

## Design and accessibility

OpenLunk uses a warm off-white background, terracotta accents, restrained borders, and Roboto text. The interface adapts from a three-column discovery layout to narrower screens. The feed separates job details from actions, presents context-aware empty states, and gives the active tab a clear visual state. Forms use visible labels and validation messages. Conversation search and people search serve different purposes, and the global people search is reduced on focused screens.

The frontend design began with the Stitch export supplied for the project. The original design archive is not included in this compact copy; the translated colors, spacing, and component styles remain in the web source and Tailwind configuration. The logo asset is included under the web public directory.

## Interviews

The scheduling page lets a company search applicants by name, username, email, or the role they applied for. Date and time are separate controls, and the page previews the candidate, title, and local appointment time before submission. An applicant can add a time zone on their profile; when available, the preview shows the candidate's local time too. Scheduling creates a conversation invitation and an OpenLunk Meet room.

The interview room is a browser-based one-to-one WebRTC starter. It includes audio and video controls, screen sharing, in-call chat, and presentation controls. Browser capabilities and permissions vary by device. For reliable calls across restrictive networks or for larger production deployments, add a managed media service or TURN infrastructure and test it in the intended hosting environment.

## Configuration and production notes

The development setup creates `openlunk/.env` from `openlunk/.env.example` when needed. Review that file before using the app beyond local development. Set a unique, strong `JWT_SECRET`, configure the public web origin, and provide a production database URL. SQLite is convenient for one local machine; a multi-instance production deployment should use PostgreSQL with planned Prisma migrations.

Uploads are stored locally in development. Production use needs durable object storage, file scanning, access rules, and retention policies. Add monitoring, rate limiting, email delivery, account recovery, and a deployment-specific security review before treating the starter as a public recruitment service. The current calendar links create events manually; connected calendar synchronization and teammate permissions are future work.
