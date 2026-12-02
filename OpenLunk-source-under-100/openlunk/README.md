# OpenLunk

OpenLunk is a strict TypeScript starter for portfolio-led recruiting, direct chat, structured offers, and one-to-one interviews. The repository uses npm workspaces: `apps/web` (React, Vite, Tailwind), `apps/api` (Express, Socket.io, Prisma), and `packages/shared` (API models and typed events).

## Start locally

Requires Node.js 22+ and npm 10+. PostgreSQL and Docker are not needed for this local starter.

```powershell
cd D:\Users\visha\Music\OpenLunk
npm install
npm run dev
```

The root `package.json` installs and launches the nested `openlunk/` workspace. If `openlunk/.env` is absent, copy `openlunk/.env.example` to `openlunk/.env` before starting.

Open the URL printed by `npm run dev` (usually `http://localhost:5173`). The API usually starts on port 3001. If either port is unavailable, the launcher chooses the next free port and keeps the UI and API URLs in sync. `npm run dev` creates the local SQLite schema and starts both servers concurrently. Other commands: `npm run typecheck`, `npm run build`, `npm run db:push`.

`npm run dev` seeds two fictional demo accounts and six sample posts automatically. The sign-in page has one-click Applicant and Company demo buttons in development. Both accounts use the password printed by `npm run db:seed` if you prefer manual login.
Profile edit supports picture uploads and correcting an account assigned the wrong role. The composer accepts a custom post label and offers an editable sample post; it never publishes sample content for a new real user automatically. The Discover sidebar includes a Notices card below Your next connection.
Accounts have unique usernames. Sign-in accepts a username or email, and the top bar searches public usernames. Companies can start a message by username and schedule a timed interview from the Interviews navigation item. UI text uses Roboto.
With the dev server and seed data running, `npm run smoke` checks login, feed, conversation, offer, and interview APIs. After changing the Prisma schema, stop the dev server and run `npm --prefix openlunk run db:generate` from the root directory; Windows can lock the generated client while the API process is running.

```text
openlunk/
  apps/
    api/
      prisma/schema.prisma
      src/{auth,posts,profiles,conversations,interviews,realtime,index}.ts
    web/
      src/pages/*.tsx
      src/{api,session,ui,styles}.tsx/.ts/.css
      tailwind.config.ts
  packages/shared/src/{index,notifications}.ts
  scripts/ensure-db.mjs
  package.json
  tsconfig.json
```

Set a real 32+ character `JWT_SECRET` in `.env` before sharing a deployment. For a production database, change the Prisma datasource provider to `postgresql`, set `DATABASE_URL` to a PostgreSQL connection string, generate a migration, and deploy it with `prisma migrate deploy`. SQLite keeps this starter runnable on a machine without Docker; it is not the intended multi-instance production database.

## Stitch design mapping

The source archive is `../stitch_professional_hiring_and_interview_platform.zip`. Its `talentbridge_design_system.md` and six `code.html` screens were inspected. Design tokens live in `apps/web/tailwind.config.ts` and `apps/web/src/styles.css`. The palette uses terracotta `#99462A` / `#D97757`, teal `#006B5F`, warm low surface `#FFF1ED`, outline `#DBC1B9`, and text `#221A17`. Typography uses Crimson Pro for display, Commissioner for UI, and Spline Sans Mono for figures. The shell uses a centered 1,128px grid, 4–32px spacing rhythm, 8–12px cards, pill buttons, and a responsive 3/6/3 feed grid.

| Stitch screen | OpenLunk route | React component |
| --- | --- | --- |
| Applicant private workspace | `/workspace` | `WorkspacePage` |
| Applicant profile portfolio | `/profiles/:id` | `ProfilePage` |
| Publish portfolio post | `/posts/new`, `/posts/:id/edit` | `PostEditor` |
| Company candidate feed | `/feed` → Talent Feed | `FeedPage` |
| Messages & job offers | `/messages` | `MessagesPage` |
| Video interview room | `/interviews/:id` | `InterviewRoom` |

The archive has no separate auth, company profile, or company composer mockup. Those screens reuse its exact visual tokens and layout rules. No screen assets were bundled; the HTML uses remote image URLs, so the React app uses generated initials and user-uploaded media.

## System architecture

```mermaid
flowchart LR
  Browser[React UI] -->|REST + session cookie| API[Express API]
  Browser <-->|typed Socket.io| RT[Realtime server]
  API --> Prisma[Prisma models]
  RT --> Prisma
  Prisma --> SQLite[(SQLite local)]
  Browser <-->|WebRTC media| Peer[Interview peer]
  RT -->|SDP + ICE signaling| Browser
```

Applicants and organizations register as distinct roles. Middleware verifies the signed HttpOnly session cookie. REST handlers check ownership or conversation membership; WebSocket handlers check membership again before joining a room or relaying signals. Only a company participant can admit the applicant from the interview lobby. The one-to-one media path is peer-to-peer WebRTC, with a public STUN server and optional TURN values in Vite environment settings. The API stores public posts, engagements, applications, conversations, offers, interviews, and media metadata through Prisma.

### Core REST routes

| Resource | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Profiles | `GET /api/profiles/me`, `PATCH /api/profiles/me`, `GET /api/profiles/:id` |
| Posts | `GET /api/posts`, `GET /api/posts/mine`, `GET /api/posts/:id`, `POST /api/posts`, `PUT /api/posts/:id`, `DELETE /api/posts/:id` |
| Engagement | `POST /api/posts/:id/engagement`, `GET/POST /api/posts/:id/comments`, `POST /api/posts/:id/apply` |
| Messaging | `GET/POST /api/conversations`, `GET/POST /api/conversations/:id/messages`, `POST /api/conversations/:id/offers`, `POST /api/conversations/offers/:offerId/respond` |
| Interviews | `POST /api/conversations/:id/interviews`, `GET /api/interviews`, `GET /api/interviews/:id`, `POST /api/interviews/:id/end` |
| Media | `POST /api/uploads` (50 MB, allowlisted MIME types) |

Socket events are declared in `packages/shared/src/index.ts`. The server emits new messages, offer updates, interview invitations, lobby state, WebRTC signaling, in-call chat, reactions, and slide changes. All DTO types are shared between API and UI. The local room URL is `/interviews/:id`; a user must be signed in and be one of its two participants to retrieve or enter it.

## Current implementation boundary

This is a functional starter, with important deployment work left:

- WebRTC is one-to-one and needs a TURN server for reliable calls across restrictive networks. It has device selection, mute/camera controls, screen sharing, RTT quality, waiting-room admission, chat, reactions, image/PDF presentation, and local `.webm` recording.
- Local recording is saved in the browser and needs explicit participant consent in a deployed product. Cloud recording is not implemented.
- Background blur and virtual backgrounds need a segmentation processor or a media service. The UI does not claim to blur video without one.
- Uploaded files are served from local disk. Move these to private object storage with authorized download links before handling confidential resumes or interview files. The starter does not send email notifications; add a transactional mail worker for invitations and offer updates.
- Add rate limiting, email verification, malware scanning, audit logging, pagination, and integration tests before public launch.
