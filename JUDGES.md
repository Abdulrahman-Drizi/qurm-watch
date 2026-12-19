# Qurm Watch: proof file for judges

Track 1, Environment. Team CyberSound.

**What it does:** a visitor reports debris caught in the mangroves near Al Mirfa. A cleanup crew finds that exact item. A caretaker compares two photos before the case can close.

[Open the app](https://qurm-watch.onrender.com/) | [API health](https://qurm-watch-api.onrender.com/api/health) | [Demo video, 1:56](https://drive.google.com/file/d/11N3nvuD6VviS4xoxcjaDG1ES8DfHxgYk/view?usp=sharing) ([copy in repo](docs/qurm-watch-demo.mp4)) | [Pitch deck](docs/qurm-watch-pitch-deck.pdf) | [README](README.md)

## Check it yourself in two minutes

The API runs on a free plan and sleeps when idle. The first sync can take about a minute. The app works while it waits.

1. **Report:** choose the sample net, write how to find it, place the pin, submit.
2. **Cleanups → Caretaker Dashboard:** open your case and press **Approve & Assign**.
3. **Cleanup Crew Field Mode:** press **Start Cleanup**, then use the sample follow-up photo.
4. **Caretaker Dashboard:** compare the photos, then press **Verify Removal** or **Reopen Case**.
5. Open the app on a second device. The case appears there when the status under the logo says **Live, synced**.

## How it works

```mermaid
flowchart LR
  V[Visitor<br/>photo, mark, finding note, pin] --> B[(This browser<br/>localStorage + photo cache)]
  C[Caretaker<br/>assign, verify or reopen] --> B
  K[Crew<br/>find, clean, after photo] --> B
  B <-->|every 4 seconds<br/>newer change wins| A[Node API<br/>server.mjs]
  A --> F[(reports.json<br/>+ uploads folder)]
  A -.->|only if an API key is set| M[Vision model]
```

A change is saved in the browser first, so a lost connection does not lose the report. The next successful poll uploads it.

```mermaid
stateDiagram-v2
  [*] --> Reported
  [*] --> UnderReview: possible duplicate nearby
  UnderReview --> Assigned: caretaker
  Reported --> Assigned: caretaker
  Assigned --> InProgress: crew
  InProgress --> AwaitingVerification: crew adds after photo
  InProgress --> Inaccessible: crew
  Inaccessible --> Assigned: caretaker
  AwaitingVerification --> Verified: caretaker
  AwaitingVerification --> Reopened: caretaker
  Reopened --> Assigned: caretaker
```

## Where the code is

| Part | File |
| --- | --- |
| App shell, navigation, 4-second sync loop | [src/App.tsx](src/App.tsx) |
| Three-step report form | [src/components/ReportWizard.tsx](src/components/ReportWizard.tsx) |
| Drawing a box on the photo | [src/components/AnnotatedImage.tsx](src/components/AnnotatedImage.tsx) |
| Map and pin picker (Leaflet) | [src/components/LagoonMap.tsx](src/components/LagoonMap.tsx) |
| Caretaker and crew screens | [src/components/OperationsView.tsx](src/components/OperationsView.tsx) |
| Browser storage, photo resizing, upload, duplicate check | [src/storage.ts](src/storage.ts) |
| Priority score rules, lagoon outline | [src/data.ts](src/data.ts) |
| Simulation model and its assumptions | [src/simulation/model.ts](src/simulation/model.ts), [src/simulation/assumptions.ts](src/simulation/assumptions.ts) |
| 3D lagoon (Three.js) | [src/simulation/Scene.tsx](src/simulation/Scene.tsx) |
| API, file storage, optional AI call | [server.mjs](server.mjs) |

The API has no framework and no runtime packages. It uses only Node's built-in modules.

## Run it

Node 22.18 or later. No keys or accounts needed.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:8787. To run the checks:

```sh
node --experimental-strip-types tests/model.mjs
```

The browser test ([tests/journey.cjs](tests/journey.cjs)) completes the whole flow at 1280 and 390 pixels: report, mark, pin, assign, upload, verify, reload. GitHub Actions runs it through [demo.yml](.github/workflows/demo.yml) when app code changes.

## What is new here

Apps that log litter exist, and some track cleanups too. [Eyesea](https://apps.apple.com/app/id6758102652) detects debris in photos and tracks recovery. [Ghost Gear Reporter](https://apps.apple.com/us/app/ghost-gear-reporter/id1358499584) records lost fishing gear with a location and photos. We do not claim photo reporting or pins as new.

Our work is on the gap between the report and the removal: a pin gets a crew near the trees, then they still have to find one net among the roots.

| What we built | Where to see it in the app | Where in the code |
| --- | --- | --- |
| The report says **how to find the item**: a box drawn on the photo, plus a note about where to stand and what to look for. Both reach the crew with the pin. | Report, step 2, then Cleanup Crew Field Mode | `ReportWizard.tsx`, `AnnotatedImage.tsx` |
| The crew screen **cannot close the case**. An after photo only moves it to Awaiting Verification. The caretaker compares the pair, then verifies or reopens. | Cleanups, both modes | `OperationsView.tsx` |
| Every case shows **whose turn it is**: five steps and one next action. Added after user feedback. | Cleanups, both modes | `CaseSteps.tsx` |
| A model of **what search time costs**. Both sides get the same debris, reports and tides. Only the search time differs. | Simulation → Model assumptions | `model.ts`: each item has a `removed` and a `without` time |

## What is real and what is simulated

| Part | Status |
| --- | --- |
| Reporting, photo marking, map pin, GPS button, assignment, after photo, verify and reopen | **Live.** Works with your own photos. |
| Sync between devices | **Live.** On free hosting, a restart erases shared cases. Each browser keeps its own copy. |
| Priority score and duplicate warning | **Live, rule based.** Not AI. |
| AI photo analysis | **Optional code, switched off on the public site.** The API health page shows `aiConfigured: false`. Nothing in the demo depends on it. |
| Visitor, caretaker and crew roles | **Demo switch.** There is no login, so anyone can pick any role. |
| The three `QW-SAMPLE` cases and crew names | **Sample data.** All three show one illustrative photo pair that was not taken at Al Mirfa. |
| Mangrove outline and hotspots on the map | **Illustrative.** Traced by hand from the satellite view, not surveyed. |
| 3D lagoon, tide, debris and crew | **Simulated.** |
| Net-hours result | **Model output from our assumptions, not a field result.** With the defaults, 12 nets over 48 hours stay caught for 60.9 net-hours with a 1-hour search and 94.2 with a 5-hour search. |
| User feedback | **Two people, informal.** What confused them and what we changed is in the [README](README.md#user-testing). They have not retested it. |
| Timed field tests | **None yet.** The Evidence page lists what we plan to measure. |

## Known limits

- The shared store needs a paid disk before real use. See the costs in the [README](README.md).
- Real use needs logins, so that only a caretaker can verify.
- There is no tide forecast. The low-tide window in the simulation is an assumption.
- Arabic covers the navigation and main labels. Other text is in English.
