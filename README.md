# Qurm Watch — AI-Powered Mangrove Protection

**From spotting pollution to proving its removal.**  
*Tatweer Hackathon — Track 1: Environment · Team CyberSound*

## The Problem
Mangrove roots in Al Mirfa Lagoon (Al Dhafra) trap plastic waste, abandoned fishing nets, and synthetic ropes. Without precise geolocation, priority triage, and before-and-after verification, cleanup crews waste time searching for debris and authorities lack reliable proof that reported pollution was actually removed.

## The Solution
Qurm Watch is a map-first environmental intelligence platform implementing a closed-loop workflow:

**Detect → Locate → Prioritize → Assign → Clean → Verify → Monitor**

- **Interactive Environmental Map:** Leaflet satellite & street map of Al Mirfa Lagoon with mangrove habitat boundaries, recurring hotspot overlays, severity markers, and status filters.
- **AI-Powered Debris Detection:** Distinguishes suspected waste (fishing nets, ropes, plastic bottles/bags, metal) from natural mangrove prop roots, with human-in-the-loop correction.
- **Intelligent Priority System:** Scores entanglement risk, proximity to roots, severity, and time open, with caretaker override.
- **Caretaker Dashboard & Cleanup Crew Field Mode:** Role-switched coordination, GPS navigation, habitat safety advisories, and post-cleanup photo uploads.
- **Before-and-After AI Verification:** Side-by-side comparison assessing whether debris appears removed, partially removed, or still visible; caretaker makes final sign-off.
- **Optional Drone Survey Mode:** Multi-frame aerial scan with explicit GPS offset safeguard (operators confirm ground pins on the map).
- **Environmental Insights:** Real-time metrics computed directly from stored case records.

## Demo & Live AI Modes
- **Demo Mode:** Works out of the box with clearly labeled sample detections and a 2-minute **Try a Sample Case** walkthrough—no API key required.
- **Live Vision AI Mode:** When `OPENAI_API_KEY` is set on the backend (`server.mjs`), `/api/analyze` and `/api/verify` call the vision model server-side without exposing keys to the browser.

## Run Locally
```bash
npm ci
npm run build
npm start   # Serves dist/ and /api/* on http://127.0.0.1:8787
```
