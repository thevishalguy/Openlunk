# OpenLunk

Run the application from this directory:

```powershell
npm install
npm run dev
```

The app workspace lives in [`openlunk/`](openlunk/README.md). The root npm scripts forward to it, so `npm run build`, `npm run typecheck`, and the database commands also work here. `npm install` creates a local `.env` file if needed. Open the URL printed by `npm run dev`; it may use a different port when the default is unavailable.
