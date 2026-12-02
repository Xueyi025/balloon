BALLOON — A Paper-Crafted Journey
VIVERSE static release · version 5.4.0

index.html is at the ZIP root. Upload the archive as the HTML/Web project;
no npm install, build server, account API, CDN, or environment variable is required.
For a local check, extract all files, then run:
  python3 -m http.server 4176 --bind 127.0.0.1
Open http://127.0.0.1:4176/ in a current desktop WebGL browser.
Use HTTP(S); double-clicking index.html (file://) is not supported by ES modules.

All JS, CSS and music paths are relative and support nested hosting directories.
Models, paper textures, rain and effects are generated locally by bundled code.
All six existing owner-supplied music recordings are included as MP3.
Existing sound effects are procedural Web Audio, also included in the JS bundle.
Audio starts after Start Journey; browser autoplay restrictions are respected.

WASD: drift; Space: rise; Shift: descend; mouse: orbit; R: checkpoint retry;
Escape: pause; B: reveal current subtitle, then advance on another press.
Map pauses the current chapter. Completion records and best/last times use
localStorage on the host origin; no progress or unlocks are preseeded.

This export preserves the source game's story, visuals, controls and gameplay.
The package is a standalone web release, not the Vite development/source project.
No claim is made that it has been uploaded or approved inside VIVERSE itself.
