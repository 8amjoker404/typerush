# TypeRush

Use Node 24 and a local MySQL or MariaDB server. The local setup uses the macOS XAMPP socket. On a fresh checkout, copy each .env.example to .env in its own directory before installing dependencies.

- `backend/.env` configures HOST, PORT, DB_NAME, DB_USER and DB_PASSWORD. Set DB_SOCKET for XAMPP or leave it empty to use DB_HOST and DB_PORT. The migration and server read the same settings. Existing environment variables take precedence.
- `frontend/.env` configures VITE_API_BASE_URL and API_PROXY_TARGET. Keep VITE_API_BASE_URL set to /api for same-origin requests. Keep credentials out of frontend variables.
- Restart the server after editing its environment. Rebuild the frontend after changes to VITE_API_BASE_URL.

```sh
npm --prefix backend ci
npm --prefix backend run migrate
npm --prefix frontend ci
npm --prefix frontend run build
npm --prefix backend start
```

In another terminal run `npm --prefix frontend run dev` and open http://localhost:5173 with WebGL 2 enabled. The server on port 3001 handles API requests only. Set VITE_API_BASE_URL to /api for the development proxy, or to http://127.0.0.1:3001/api for direct access from the same computer.

## Separate hosting

1. Deploy `backend` as a Node service. Run `npm ci`, configure the MySQL connection, then run `npm run migrate` and `npm start`. Use HOST=0.0.0.0 if required by the hosting platform. Use the assigned PORT. Leave DB_SOCKET empty for a network database.
2. Set `FRONTEND_ORIGINS=https://play.example.com` on the backend. Provide exact browser origins separated by commas without paths or trailing slashes.
3. Build `frontend` separately with `VITE_API_BASE_URL=https://api.example.com/api` set at build time. Run `npm ci` and `npm run build`, then serve only `frontend/dist` on the static host. Replace both example domains with your actual addresses.
4. Check `GET /` on the API host for the running status. `GET /health/db` runs a MySQL query and returns 200 when connected or 503 on failure. These routes do not expose database credentials.

The migration creates the configured MySQL database and scores table. Open typerush → scores in phpMyAdmin to inspect results.

## Career

Open Career from the garage to race across three championships of three events each. Finish in the top three to unlock the next event. Earn credits for finishing, accuracy and first podiums. The workshop sells three levels each of gearbox response and turbo duration. Free races also earn credits. Career progress is stored in the current browser under `typerush.career` and is separate from the MySQL leaderboard.

## Racing

Use the model arrows to switch vehicles and the swatches to choose a finish. Each vehicle remembers its own paint in this browser. See [vehicle sources and build instructions](frontend/public/cars/SOURCES.md).

Drag left or right to spin the turntable through 360° at a fixed viewing angle. Double-click to reset. With the preview focused, use the arrow keys to rotate and Home to reset.

Pick a car, course and opponent difficulty. After the countdown, type the highlighted character to accelerate. Retry errors in place. A streak covering 10% of the passage, rounded up to a whole character, activates two seconds of boost. Each track draws a new story at the start of each race and excludes the previous passage. Mistakes reset the charge. Boost increases acceleration and top speed while keeping the full passage required. Enable sound to hear the start lights and boost. Press Escape to return to the garage. The sound control toggles engine audio. Cars differ visually and use the same typing physics.

Run `npm --prefix frontend test` for motion, boost and story tests. Run `npm --prefix backend test` against the migrated database for the API integration test. Test writes are rolled back.

## Project layout

- `frontend/src/pages` contains Garage, TrackSelect and Race. Shared interface elements live in `components`.
- `frontend/src/game` handles 3D rendering, motion and controls. The course definitions and story pools live in `data`.
- `frontend/src/api` handles HTTP requests. The viewport hook and styling live in `hooks` and `styles`.
- `backend/server.js` starts the server. `app.js` wires up middleware and routes. Configuration lives in `config`. Each route in `backend/routes/scores.js` handles its own validation and database queries.

## Scores

GET /api/scores returns the ten fastest scores. Add ?track=0, 1 or 2 for a single course. POST /api/scores accepts driver, car, track, wpm, accuracy and ms as JSON. Scores are client-reported and intended for local play.
# typerush
