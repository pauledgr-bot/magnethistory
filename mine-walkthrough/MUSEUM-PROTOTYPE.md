# Magnet Mine — Museum Mode prototype

This is a separate prototype based on main commit dbc34f931144de3a6460acead1b78e132e921fcb (walkthrough v2.0.2). The live index.html and assets/game-v21.js have not been changed. The original source is pinned in branch backup/pre-museum-2026-12-22. Do not merge or publish before Paul approves.

## Run locally
Download the museum-mode-prototype branch as a ZIP and extract it. Open Terminal in the extracted repository folder. Run:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/mine-walkthrough/museum.html in Chrome or Safari. Keep Terminal open. The repository includes the required original assets. Start Museum Mode, or wait two minutes with idle activation enabled. Stop Museum Mode or interact with the page to restore manual control; an underway cage trip completes normally. A user click is needed to enable sound under browser autoplay policies.

## Behaviour
Semi-random tours use collision-checked graph routes sampled from existing walkable centre-lines and modelled stope approaches. The tour pauses to look upwards and displays credited historical records or photographs. It walks to the shaft landing and uses the original animated cage for levels 4–16. Levels 1–3 use an explicitly labelled selector transition, not an invented cage link. It varies its order, prioritises unvisited levels and starts another cycle. Geometry, historical qualifications, and existing archive contents remain unchanged. A separate browser storage key protects live walkthrough progress.

## Test record (22 Dec 2026)
- JavaScript syntax check passed.
- A Node simulation using real engine geometry with mocked DOM/WebGL audited all 16 landing-connected graphs and seven reachable stopes.
- A 35-minute simulated tour visited all 16 levels, performed at least 12 cage trips, and exercised viewing stops and exhibit phases; sampled positions passed engine collision checks.
- A separate simulated-clock test passed two-minute idle activation and manual takeover.
- No real rendered-browser, audio, iPad or prolonged kiosk endurance check was possible in the development environment. Confirm these visually before deployment.
- This prototype tours the main 16-level walkthrough only; the South Adit and separate ventilation-study simulations remain manual.
- The displayed routes are reconstructed—not a physical-navigation guide.
