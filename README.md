# Qurm Watch: report it, find it, prove it's gone

Visitors photograph debris caught in mangroves near Al Mirfa Lagoon. A caretaker assigns the patch to a crew, then compares before and after photos to decide whether the same item was removed. UAE grey mangroves (*Avicennia marina*) have thin pencil-like breathing roots called pneumatophores. The example photo illustrates a different root form.

[Live site](https://qurm-watch.onrender.com/) | [API health](https://qurm-watch-api.onrender.com/api/health) | [Demo video, 1:56](https://drive.google.com/file/d/11N3nvuD6VviS4xoxcjaDG1ES8DfHxgYk/view?usp=sharing) ([copy in repo](docs/qurm-watch-demo.mp4)) | [Pitch deck](docs/qurm-watch-pitch-deck.pdf) | [Proof file for judges](JUDGES.md)

## The problem
Abandoned nets are a known problem here. One cleanup at Al Mirfa port removed about 4,700 kg of waste, including 3,400 kg of abandoned and banned nets, with 155 volunteers ([Gulf News, page dated 1 January 2019](https://gulfnews.com/uae/environment/4700kg-of-marine-litter-removed-in-abu-dhabi-1.61198468)). A map pin brings a crew near the trees. They still have to find one net among the roots, and nobody else can tell whether that same net was removed.

## Try the simulation

The homepage opens on the illustrative lagoon. Select **Play the lagoon demo** for the 45-second sequence. Pause, scrub, or choose a camera to inspect the first net. The counters sum caught time across all modeled nets. Open **Model assumptions** to compare identical search times. **Report debris** starts a report. **Live cases** opens the operational overview.

A local 30-second foreground replay on a Dell G15 5515 using headless Chrome 159.0.8154.112 at 1280 × 900 delivered a median animation-frame callback rate of 145 FPS (4,306 intervals). This single-machine browser measurement describes the test setup.

## Try it in two minutes
1. Open **Report**, select the prepared sample, confirm its category and map pin, and submit. For your own photo, drag across the debris when AI is unavailable.
2. In **Cleanups**, select the case and choose **Approve & Assign**.
3. In **Cleanup Crew Field Mode**, start cleanup and upload the after photo. Built-in examples also offer a prepared follow-up.
4. Return to **Caretaker Dashboard** and verify or reopen the case after comparing both photos.
5. In **Simulation**, select **Guided demo** for a 45-second comparison.

## What works today
Manual marking, map pins, crew assignment, photo evidence and caretaker review work without a model. Photos are redrawn at up to 1600 pixels and local reports reference cached images by URL. An available API receives uploads and shares reports across browsers. Role selection demonstrates the handoff. There is no authentication. Use public-demo photos suitable for sharing.

The map opens on the mangrove lagoon east of Al Mirfa town. Its outline is traced by hand from the satellite view. The three `QW-SAMPLE` cases show one illustrative net at three stages: reported, awaiting verification and verified. Crew names, overlays and prepared annotations are illustrative. Live AI requires a server-side key and validated model output. The lazy-loaded simulation compares net-hours under identical debris arrivals and editable search-time assumptions.

## User testing
Two people tried the app and sent written feedback. Both are university students, one of them at Al Ain University. This is a small, informal sample. We did not time tasks, and neither person has tried the version with the changes below.

Both said the app worked and the main features were usable. Neither found it intuitive. One said it took effort to see how the features connect to the cleanup process, and might use it if its purpose were explained more clearly. The other would consider using it if the navigation were simpler.

| What confused them | What we changed on 19 December |
| --- | --- |
| It was not intuitive, and navigation was difficult (both) | The menu went from seven items to four, plus **More**. On a phone it now fits on one row. |
| The interface felt cluttered (one) | On phones, the header and case counts take less space. |
| It was hard to see how the features connect to the cleanup process | Every case shows five steps and a **Next** line saying whose turn it is and what to do. |
| The purpose of the app should be explained more clearly | **Not changed yet.** |

Timed field tests: **0**. No caretaker, cleanup crew or Al Mirfa visitor has tested it yet. See **More → Evidence** for what we plan to measure.

## How this differs from existing tools
The closest tools already do part of this, so we do not claim photo reporting or pins as new.

| Tool | What it does | What Qurm Watch adds |
| --- | --- | --- |
| [Eyesea](https://apps.apple.com/app/id6758102652) | Detects debris in photos and tracks cleanups | A finding note and a marked photo for one item, and a caretaker who must confirm that same item is gone |
| [Ghost Gear Reporter](https://apps.apple.com/us/app/ghost-gear-reporter/id1358499584) | Records lost fishing gear with a location and photos | The steps after the report: assign, remove, compare, reopen |
| [Debris Tracker](https://debristracker.org/), [Clean Swell](https://www.coastalcleanupdata.org/), [Litterati](https://www.litterati.org/) | Collect litter data | Work on a single case from report to proof |

We compared public descriptions of these tools. We have not tested every feature of each one.

## Who runs it and what it costs
Team CyberSound runs the prototype on free hosting. A pilot needs a caretaker who reviews cases and a crew that already cleans the area. No organisation has agreed to run it yet.

| Monthly cost | Demo today | Always on |
| --- | --- | --- |
| Static site | $0 | $0 |
| API | $0, sleeps when idle | $7 |
| 5 GB disk for reports and photos | Not available on the free plan | $1.25 |
| **Total** | **$0** | **$8.25, about AED 30** |

These are [Render's list prices](https://render.com/pricing), checked on 19 December 2026. They leave out crew time, extra bandwidth and optional AI calls.

The API deploys `main`. The existing static site deploys `recreate-v2`, which must be fast-forwarded to the tested release commit to publish frontend changes. Render settings:

| Service | Build | Start or publish | Settings |
| --- | --- | --- | --- |
| Existing static site | `npm ci && npm run build` | Publish `dist` | `VITE_API_URL=https://qurm-watch-api.onrender.com` at build time |
| Free Node web service | `npm ci && npm run build` | `npm start` | Health check `/api/health` |

Free compute can sleep. Shared reports and uploads use ephemeral files and can disappear after spin-down, restart or deployment. Durable shared storage is pending. Optional model calls incur provider charges. The per-process ceilings are 10 calls per IP per hour and 100 across the service per UTC day by default. Set `AI_DAILY_LIMIT` to override the daily ceiling. [Render free service limits](https://render.com/docs/free)

## Run locally
Use Node 22.18 or later. Run `npm ci`, `npm run build`, then `npm start`. Open http://localhost:8787. Leave VITE_API_URL unset for same-origin local use. Run `node tests/model.mjs` for the deterministic model checks. GitHub Actions runs the browser journey against the production build at 1280 and 390 pixels.

## AI tools used
Codex and Claude assisted with code, tests and documentation. Claude also helped produce the demo video and pitch deck. Optional image analysis uses the server-side OpenAI model specified by VISION_MODEL (default gpt-4o-mini). Set OPENAI_API_KEY only on the API service.

## Team
Team CyberSound: Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer, and Faheem Abdul Azees.

Commits by `firstTimeUser` are from Abdulrahman Ahmad Drizi's second GitHub account.

## Changes since Milestone 3
- After feedback from two users: a shorter menu, a tighter phone layout, and a five-step progress guide with the next action on every case. See [User testing](#user-testing).

Manual marking and caretaker review replace simulated upload verdicts. The prototype adds an independent sync API, resized photo uploads, illustrative labels, a seeded net-hours simulation, an Evidence page and an updated browser journey.

On 19 December we fixed problems found while filming the demo:

- The map now opens on the mangroves. Before, it opened on the port, about 4 km away.
- Going back in the report form keeps the pin in view. The browser test now checks this.
- Five sample cases that reused one photo as different debris are now three stages of one net.
- The duplicate warning covers 30 metres instead of 140, so separate nets in one lagoon are not flagged.
- We removed an unused drone screen and added [JUDGES.md](JUDGES.md).
