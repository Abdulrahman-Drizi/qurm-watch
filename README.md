# Qurm Watch: report it, find it, prove it's gone

Visitors photograph debris caught in mangroves near Al Mirfa Lagoon. A caretaker assigns the patch to a crew, then compares before and after photos to decide whether the same item was removed. UAE grey mangroves (*Avicennia marina*) have thin pencil-like breathing roots called pneumatophores. The example photo illustrates a different root form.

[Live site](https://qurm-watch.onrender.com/) | [API health](https://qurm-watch-api.onrender.com/api/health). Video link pending recording.

## Try the simulation

The homepage opens on the illustrative lagoon. Select **Play the lagoon demo** for the 45-second sequence. Pause, scrub, or choose a camera to inspect the first net. The counters sum caught time across all modeled nets. Open **Model assumptions** to compare identical search times. **Report debris** starts a report. **Live cases** opens the operational overview.

A local 30-second foreground replay on a Dell G15 5515 using headless Chrome 159.0.8154.112 at 1280 × 900 delivered a median animation-frame callback rate of 145 FPS (4,306 intervals). This single-machine browser measurement describes the test setup.

## Try it in two minutes
1. Open **Report**, select a prepared example, confirm its category and map pin, and submit. For your own photo, drag across the debris when AI is unavailable.
2. In **Cleanups**, select the case and choose **Approve & Assign**.
3. In **Cleanup Crew Field Mode**, start cleanup and upload the after photo. Built-in examples also offer a prepared follow-up.
4. Return to **Caretaker Dashboard** and verify or reopen the case after comparing both photos.
5. In **Simulation**, select **Guided demo** for a 45-second comparison.

## What works today
Manual marking, map pins, crew assignment, photo evidence and caretaker review work without a model. Photos are redrawn at up to 1600 pixels and local reports reference cached images by URL. An available API receives uploads and shares reports across browsers. Role selection demonstrates the handoff. There is no authentication. Use public-demo photos suitable for sharing.

Crew rosters, overlays, seeded cases and prepared annotations are illustrative. Live AI requires a server-side key and validated model output. The lazy-loaded simulation compares net-hours under identical debris arrivals and editable search-time assumptions.

## User testing
Documented sample size: **0**. No real test notes, comparison screenshots, participant roles or measured times have been supplied. See **Evidence** for the status of each measure.

## How this differs from existing tools
Debris Tracker collects debris observations, Clean Swell records cleanup items, and Litterati uses photographed litter for data collection. Qurm Watch focuses on the handoff from a specific patch to a crew and a caretaker's review of the same item after cleanup. [Debris Tracker](https://debristracker.org/) | [Clean Swell](https://www.coastalcleanupdata.org/) | [Litterati](https://www.litterati.org/)

## Who runs it and what it costs
Team CyberSound runs the prototype. The API deploys `main`. The existing static site deploys `recreate-v2`, which must be fast-forwarded to the tested release commit to publish frontend changes. Render settings:

| Service | Build | Start or publish | Settings |
| --- | --- | --- | --- |
| Existing static site | `npm ci && npm run build` | Publish `dist` | `VITE_API_URL=https://qurm-watch-api.onrender.com` at build time |
| Free Node web service | `npm ci && npm run build` | `npm start` | Health check `/api/health` |

Free compute can sleep. Shared reports and uploads use ephemeral files and can disappear after spin-down, restart or deployment. Durable shared storage is pending. Optional model calls incur provider charges. The per-process ceilings are 10 calls per IP per hour and 100 across the service per UTC day by default. Set `AI_DAILY_LIMIT` to override the daily ceiling. [Render free service limits](https://render.com/docs/free)

## Run locally
Use Node 22.18 or later. Run `npm ci`, `npm run build`, then `npm start`. Open http://localhost:8787. Leave VITE_API_URL unset for same-origin local use. Run `node tests/model.mjs` for the deterministic model checks. GitHub Actions runs the browser journey against the production build at 1280 and 390 pixels.

## AI tools used
Codex assisted with implementation and testing. Optional image analysis uses the server-side OpenAI model specified by VISION_MODEL (default gpt-4o-mini). Set OPENAI_API_KEY only on the API service.

## Team
Team CyberSound: Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer, and Faheem Abdul Azees.

## Changes since Milestone 3
Manual marking and caretaker review replace simulated upload verdicts. The prototype adds an independent sync API, resized photo uploads, illustrative labels, a seeded net-hours simulation, an Evidence page and an updated browser journey.
