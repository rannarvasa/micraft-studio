# Maintaining Blockstory Studio

Work from this directory with Node.js 24. Read README.md, DEVELOPMENT_STATUS.md and the relevant contract in docs before changing a project format or command. Use npm ci for a clean source setup. The released dist assets must work without a package registry or remote service.

## Compatibility

- A project is versioned JSON. Add a tested migration in src/schemas/project.ts before changing required fields. Preserve IDs, time units, handedness, entity look data, media and ownership. Keep all three example pairs loadable.
- Use one timeline. Both scripts and visual edits write Project.clips. Reconstruct the same transforms at a requested time without relying on earlier playback. Seed randomness. Cover pause, reverse seeks and exact boundaries in tests.
- Review additions to the capability catalog, compiler and AI context together. Use the SDK for reviewed TypeScript behaviors. Do not run source supplied by a scene, command, glTF, package or project.
- Keep render logic outside React and demo-specific staging outside the renderer. Art, characters and environments should remain original. Dispose of resources on removal. Preserve separate editor and movie cameras.
- Keep imported media self-contained. Keep browser persistence local. Never introduce an external dependency at runtime without an explicit user decision.

## Review

Run npm test, npm run build and npm run test:e2e. Use Playwright in current Chromium with WebGL 2. Inspect opening, moving, pickup, orbit and title frames when changing the engine. Confirm a short movie decodes and the service worker reloads offline. Review changes to lockfiles and generated examples. Record exact checks and open issues in DEVELOPMENT_STATUS.md. Do not commit test outputs, node_modules or private user projects.
