# Task Manager web client

React, TypeScript and Vite power a Turkish-language Kanban board. [Open the demo](https://yusuftepe.github.io/task-manager-fullstack/) or follow the [full-stack setup](../README.md#run-the-full-stack) for accounts and persistence.

Use Node.js 24 and run `npm ci` in this directory.

| Command | Result |
| --- | --- |
| `npm run dev` | Start the web client. Vite proxies `/api` to localhost port 8080. |
| `npm run dev -- --mode demo` | Open the in-memory sample board without a backend. |
| `npm run lint` | Check the TypeScript and React code. |
| `npm test` | Run Playwright in installed Google Chrome, including a phone viewport. |
| `npm run build` | Type-check and build the full client in `dist/`. |
| `npm run build:demo` | Build the sample board with relative asset paths for GitHub Pages. |

For a separate API host, set `VITE_API_URL` in `.env.local` before starting Vite or building the app. Include the `/api` suffix and allow the web origin in the backend's `CORS_ORIGINS`. Vite variables are visible to browsers. Keep signing keys and database credentials on the server.

The full build uses browser history routing, so static hosts must serve `index.html` for application routes. The included Nginx configuration handles this. Service worker registration is limited to the full production build.
