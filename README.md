# <img src="task-manager-frontend/public/icon-192.png" width="48" alt="" align="center"> Brewdo

[![Task Manager CI](https://github.com/yusuftepe/task-manager-fullstack/actions/workflows/ci.yml/badge.svg)](https://github.com/yusuftepe/task-manager-fullstack/actions/workflows/ci.yml)

Brewdo is a shared Kanban board built with **Java 25, Spring Boot, PostgreSQL, React and TypeScript**. Create projects, invite registered users, assign work and move tasks from To Do to Done. The interface is in Turkish.

**[Try the interactive board](https://yusuftepe.github.io/task-manager-fullstack/)** · [Run the full stack](#run-the-full-stack) · [API](#api) · [Tests](#tests)

The sample board opens as Selin. Select **Sadece benimkiler** to see her assignments, then follow **Kayıt akışı** and click **Tamamla**. The greeting changes when Selin finishes her work, even if the team still has tasks left. Turn off the filter to see everyone’s work again.

The demo keeps changes in memory until you refresh. You can also [run it locally](task-manager-frontend/README.md) without a backend. The full app adds sign-in, membership management and persistent storage.

[![Sample board showing six tasks, three team members and completion progress](docs/images/board.png)](https://yusuftepe.github.io/task-manager-fullstack/)

Coffee beans mark work waiting to start. A brewer marks work in progress, and a steaming cup marks completed tasks. Starting a task sends beans into the filter and brews coffee in the carafe. Completing it tips the carafe into a cup, then steam rises. Both transitions work with buttons and drag-and-drop. The board skips the animation if your device requests reduced motion.

<details>
<summary>Projects after sign-in</summary>

![The cat naps next to the project list before waking up on the board](docs/images/projects.png)

</details>

<details>
<summary>Mobile task editor</summary>

<img src="docs/images/edit.png" alt="Edit a title, description, assignee and due date on a phone" width="300">

</details>

## How it works

- The API authenticates requests with a signed JWT. Registration returns an ID, email and name. Passwords are stored as BCrypt hashes.
- A project membership connects a user to a project and holds the role. Creating a project also creates its owner in the same transaction.
- Owners can add existing accounts by email and manage membership. A member can leave. The last owner must add another owner before leaving.
- Both roles can create, edit, move and delete tasks. An assignment refers to a membership in that project. Removing a member clears their assignments and preserves the tasks.
- The welcome panel links to the first in-progress task assigned to you, then the first unstarted one. The personal filter updates the column counts while the progress bar tracks the entire team.
- The board supports drag and drop and button controls. Install the full app as a PWA on localhost or HTTPS. Task operations require the API.

## Run the full stack

Install Docker with Compose v2 or newer. From a fresh checkout, generate local credentials using a POSIX shell and OpenSSL.

```sh
git clone https://github.com/yusuftepe/task-manager-fullstack.git
cd task-manager-fullstack
(umask 077; test -e .env || printf 'DB_PASSWORD=%s\nJWT_SECRET=%s\n' "$(openssl rand -hex 24)" "$(openssl rand -hex 48)" > .env)
docker compose up --build --wait
```

Open [localhost:8088](http://localhost:8088) and choose **Kayıt Ol** to register. To try collaboration, register another account in a private window and add its email via **Üye ekle**. No email is sent.

Nginx serves React and proxies `/api` to Spring Boot. Only the web port is published to the host, on loopback. The database uses a named volume. Run `docker compose down` to stop the stack and keep your data. Keep the same database password when restarting with an existing volume.

### Local development

For separate processes, run PostgreSQL with an empty `taskmanager` database. Install JDK 25 and Node.js 24. Set the environment variables in your terminal or IDE before starting the API. Compose reads the root `.env` automatically, standalone Java does not.

| Variable | Purpose | Default for separate processes |
| --- | --- | --- |
| `DB_URL` | JDBC connection | `jdbc:postgresql://localhost:5432/taskmanager` |
| `DB_USER` | PostgreSQL user | `postgres` |
| `DB_PASSWORD` | Database password | Required |
| `JWT_SECRET` | Signing secret, at least 32 random bytes | Required |
| `CORS_ORIGINS` | Comma-separated allowed browser origins | `http://localhost:5173` |
| `VITE_API_URL` | Frontend API base, including `/api` | `/api` via Vite proxy |
| `APP_PORT` | Compose web port | `8088` |

```sh
# Terminal 1, from the repository root
cd task-manager
./mvnw spring-boot:run

# Terminal 2, from the repository root
cd task-manager-frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The development proxy forwards API calls to port 8080. See the [frontend guide](task-manager-frontend/README.md) for the stand-alone demo.

## API

Use JSON bodies. After login, send the returned token in the `Authorization: Bearer <token>` header. Tokens expire after 24 hours.

| Method | Path | Action |
| --- | --- | --- |
| POST | `/api/users/register` | Create an account with name, email and password |
| POST | `/api/users/login` | Exchange email and password for a JWT |
| GET, POST | `/api/projects` | List your projects or create one |
| GET | `/api/projects/{id}` | Read a project |
| GET, POST | `/api/projects/{id}/members` | List members or add a registered user with a role |
| DELETE | `/api/projects/{id}/members/{memberId}` | Remove a member or leave |
| GET, POST | `/api/projects/{id}/tasks` | List tasks or create a task |
| PUT | `/api/projects/{id}/tasks/{taskId}` | Replace editable fields, preserving status |
| PATCH | `/api/projects/{id}/tasks/{taskId}/status` | Set `TODO`, `IN_PROGRESS` or `DONE` |
| DELETE | `/api/projects/{id}/tasks/{taskId}` | Delete a task |

Example task body for POST or PUT. Use the membership `id` returned by the members endpoint as `assigneeId`. Set it to `null` to unassign. Dates use ISO calendar dates without a time zone.

```json
{
  "title": "Review the mobile layout",
  "description": "Check the task editor at 375px",
  "assigneeId": 7,
  "dueDate": "2030-04-15"
}
```

## Tests

```sh
(cd task-manager && ./mvnw test)
(cd task-manager-frontend && npm ci && npm run lint && npm run build && npm test)
```

Local API tests use an isolated in-memory H2 database. The tests recreate their schema. Only point `BOARD_TEST_URL` at a disposable test database. Browser tests use Playwright with Google Chrome and start a temporary demo server. GitHub Actions runs the API suite with a disposable PostgreSQL service and checks the web build and browser flows.

GitHub Pages deployments run one at a time after both test jobs pass. Each run checks the current tip of `main` when its turn arrives. If a newer commit has landed, the run skips publishing and leaves the live demo unchanged.
