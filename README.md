# P.S. invitation app prototype

A mobile-first invitation creation, personalization, opening, and RSVP prototype built with Next.js. The current interface follows the Figma P.S. design system with DM Sans, paper materials, soft paper colors, and visual editing controls.

## Start the P.S. prototype

```sh
npm install
npm run dev -- --port 3102
```

- `http://localhost:3102/` — prototype home.
- `http://localhost:3102/demo/send` — create an event invitation, customize the experience, then personalize and share individual copies.
- `http://localhost:3102/demo/open` — sample guest opening and RSVP experience.

The current P.S. flow supports paper and color selection, left/center/right text layouts, optional notes/photos/drawings, individual invitation links, and RSVP replies with optional voice notes. The guest experience supports tapping or swiping through the invitation, changing a response, and keeping the invitation.

Creation drafts and RSVP records in the `/demo` flows are saved in browser local storage. Submitted replies appear on the host's guest screen in the same browser. Cross-device RSVP delivery for these flows is not connected to the backend yet. Invitation links contain a snapshot of the invitation, so use sample content when sharing this prototype.

## Verification

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run test:e2e
```

Browser tests use installed Google Chrome and start an isolated server on port 3101. They cover creation, optional-detail dialogs, materials, individual sharing, opening gestures, RSVP attachments, saved replies, and host readback.

## Project structure

- `src/app`: home, `/demo/send`, `/demo/open`, and error states.
- `src/components`: current P.S. screens, shared editors, and styles.
- `src/lib`: invitation and RSVP schemas, persistence, and paper colors.
- `public`: fonts and artwork used by the current interface.
- `tests` and `e2e`: saved-data compatibility and browser checks.

The earlier server-backed app, Supabase integration, and standalone demo routes have been retired. No backend credentials are required. Saved draft and invitation-link compatibility is retained for the current prototype.
