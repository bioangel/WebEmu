# Repository Guidelines

## Project Structure & Module Organization

WebEmu is a Vite + Three.js web player for Sega Mega Drive ROMs. Application code lives in `src/` (`main.js` handles UI/emulator lifecycle, `stage.js` renders the Three.js stage and CRT shader, `style.css` contains the interface styles). `public/vendor/emulatorjs/` stores the pinned EmulatorJS runtime, localization, compression helpers, and Genesis Plus GX WASM cores. The bundled open-source demo ROM and its license are in `public/roms/`. `index.html` is the Vite entry point; `dist/` is generated output and must not be edited.

## Build, Test, and Development Commands

```powershell
npm install          # Install dependencies
npm run dev          # Serve locally at http://127.0.0.1:5173
npm run build        # Create production files in dist/
npm run preview      # Serve dist/ at http://127.0.0.1:4173
```

Append `?demo=1` to either local URL to auto-load the bundled demo ROM. If dependency downloads are blocked, configure an HTTP proxy first (for example `npm config set proxy http://127.0.0.1:10808`).

## Coding Style & Naming Conventions

Use 2-space indentation, single quotes, semicolons, and ES modules. Name classes in `PascalCase`, functions and variables in `camelCase`, and constants in `UPPER_SNAKE_CASE`. Keep emulator lifecycle and DOM wiring in `main.js`; Three.js scene, texture, and shader logic belongs in `stage.js`. Add CSS in `style.css` and avoid inline styles except for dynamic runtime values.

## Testing Guidelines

There is no automated test framework yet. Validate changes with `npm run build` and a browser smoke test against both the local demo ROM and a user-owned ROM. Confirm that the status becomes `运行中`, the footer shows `TEXTURE`, and pause, resume, reset, fullscreen, CRT, and auto-orbit controls work. Also verify there are no missing local assets in the console. Do not commit commercial ROMs or copyrighted game assets.

## Commit & Pull Request Guidelines

This project has no Git history, so no commit convention is established. Use concise imperative subjects such as `Add controller remapping` and keep each commit focused. Pull requests should include a summary, validation commands, browser/OS details, linked issues, and screenshots or recordings for visible UI changes.

## Configuration & Security

All emulation assets are local under `public/vendor/emulatorjs/`; do not add CDN dependencies for cores or scripts. ROM files are processed in the browser and are never uploaded. Keep secrets and personal ROMs out of the repository, and preserve the EmulatorJS and Genesis Plus GX license files when updating vendored assets.


