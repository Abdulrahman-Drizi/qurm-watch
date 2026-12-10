# Qurm Watch

[Open the live app](https://qurm-watch.onrender.com/) · [Public check-in walkthrough](https://qurm-watch.onrender.com/demo/) · [Screenshot walkthrough](docs/demo.md)

Team CyberSound’s Tatweer Check-in 2 prototype for Track 1 — Environment. One report connects a shoreline observation at Al Mirfa Lagoon to a mapped field visit and a caretaker’s verification.

## Run locally

Use Node.js 22 LTS or newer. From the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. For the production build, run `npm run build`, then `npm run preview`. Render static-site settings are build command `npm ci && npm run build` and publish directory `dist`.

## Two-minute judge walkthrough

1. Choose **Try a sample case**. Inspect the fishing net, toggle **Sample highlight**, and read the viewpoint note beside the illustrative pin.
2. Choose **Assign to cleanup crew**. The demo role switches on this device. Use the field card to identify where to stand and what to look for.
3. Choose **Item found**, then **Use sample follow-up photo**. Review the visit note and **Submit for verification**.
4. Compare **Before** and **After**, then **Verify cleanup**. Expand the status history. **Restart sample case** resets only the illustrative case.

For a fresh report choose **Report debris**, upload or capture a photo, optionally drag a rectangle, tap the map, add a viewpoint note and submit. For a missed patch use **Couldn’t locate it** and return the reason for clarification. A caretaker can also request another visit and retain earlier evidence.

## Prototype scope

React, TypeScript, Vite and bundled Leaflet 1.9.4. OpenStreetMap provides online map tiles. Coordinates and viewpoint notes remain available if tiles fail. Opening external maps requires connectivity. The sample images are generated illustrations of one viewpoint and the pin is approximate. Highlights are prepared or manually drawn. Photos are resized to a maximum 1600 pixels and stored with reports in IndexedDB in this browser. Clearing site data removes the reports. Submitted steps survive refresh; unfinished form inputs are temporary. Roles are simulated on one device. There is no account, backend, automatic detection, or cross-device synchronization.

## Planned field test

With permission from a local caretaker, have one reporter document a safe, accessible patch from the footpath. Give a separate volunteer the field card and record whether they find the correct patch, time to locate it, and any clarification needed. Have the caretaker compare the matched-angle photos and record whether they can verify the outcome. Compare with a description-only attempt. No field test or cleanup outcome is claimed. Locally hosted vision assistance and optional drone imagery are future experiments.

## Team CyberSound

Abdulrahman Ahmad Drizi (leader), Clark Kevin Montemayor, Muhammad Faraj Ameer, and Faheem Abdul Azees.
