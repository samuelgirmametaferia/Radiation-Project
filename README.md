# RadLab 3D — Web Prototype

This folder contains a small WebGL prototype of the RadLab 3D concept. It's intentionally lightweight and uses three.js for rendering.

Files:
- `index.html` — UI and canvas container
- `style.css` — basic styling for HUD and controls
- `main.js` — prototype simulation (alpha, beta, gamma visuals, shields, simple Geiger counter)

How to run:
1. Start a local HTTP server from the `Radiation` folder (recommended). Examples:

PowerShell (if Python installed):
```powershell
python -m http.server 8000
```

Node (if you have `http-server`):
```powershell
npx http-server -c-1 -p 8000
```

2. Open `http://localhost:8000` in your browser.

Notes & next steps:
- This is a first prototype. Physics are simplified for clarity and interactivity.
- Next improvements: better gamma attenuation using NIST μ(E) tables, continuous energy loss models for α/β, cloud chamber rendering, and a lesson/quiz UI.

If you'd like, I can extend this prototype to add more realistic attenuation data, a cloud chamber view, or author a short lesson walkthrough.
