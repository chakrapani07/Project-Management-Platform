<div align="center">

<img src="https://projectmanagementplatform.vercel.app/logo.webp" alt="Project Manager" height="72" />

### Plan projects, assign tasks and track progress with your team.

A lightweight Jira/Trello-style platform with a React front end, a FastAPI back end<br />and a **Policy-Based Access Control (PBAC)** engine that decides every action from data.

[![Live app](https://img.shields.io/badge/Live_App-projectmanagementplatform.vercel.app-1272db?style=for-the-badge&logo=vercel&logoColor=white)](https://projectmanagementplatform.vercel.app/)

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18+-61DAFB?style=flat-square&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.x-D71F00?style=flat-square&logo=sqlalchemy&logoColor=white)
![Alembic](https://img.shields.io/badge/Alembic-migrations-6BA81E?style=flat-square)
![JWT](https://img.shields.io/badge/JWT-PyJWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)
![Pytest](https://img.shields.io/badge/Pytest-0A9EDC?style=flat-square&logo=pytest&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)

[**Overview**](#overview) &nbsp;•&nbsp;
[**Stack**](#stack) &nbsp;•&nbsp;
[**Architecture**](#architecture) &nbsp;•&nbsp;
[**Database**](#database) &nbsp;•&nbsp;
[**PBAC**](#pbac) &nbsp;•&nbsp;
[**Install**](#install) &nbsp;•&nbsp;
[**Docker**](#docker) &nbsp;•&nbsp;
[**API**](#api) &nbsp;•&nbsp;
[**Env**](#env) &nbsp;•&nbsp;
[**Tests**](#tests) &nbsp;•&nbsp;
[**Trade-offs**](#tradeoffs)

</div>

---

<a id="overview"></a>

## 📖 1. Project overview

### What it does

Project Manager lets a team register and sign in securely, create **projects**, invite members, create **tasks** inside a project, assign them to members, and move them through `Todo → In Progress → Completed`. A dashboard summarises progress, overdue work and recent activity.

### Why it was developed

The application demonstrates a production-style back end and front end where **authorization is a first-class concern**. Business rules such as "only the project owner can delete a project" or "a task cannot be completed without an assignee" are expressed as data in `policies.json` and evaluated by one engine, not as `if` statements scattered through route handlers.

### Major features

<table>
  <tr>
    <td width="50%" valign="top">

### 🔐 Authentication

- Registration, login and logout with **server-side token revocation**
- Sliding session refresh with an absolute session cap
- 30-minute idle timeout and cross-tab session sync
- Timing-safe login (dummy hash for unknown e-mails)

</td>
    <td width="50%" valign="top">

### 📁 Projects and members

- Create, edit, delete, search and paginate projects
- Per-project membership; owner adds members by e-mail or id
- Removing a member unassigns their open tasks
- Task summary and a segmented progress bar

</td>
  </tr>
  <tr>
    <td width="50%" valign="top">

### ✅ Tasks

- Create, edit, delete, change status, priority, due date, assignee
- Search, filter (status, priority, assigned to me), sort, paginate
- Tasks without a due date always sort last
- Completion checklist explained in the UI

</td>
    <td width="50%" valign="top">

### 📊 Dashboard

- Project and task totals, completion donut
- Overdue alert and quick actions
- Recent tasks and recent projects
- Scoped strictly to projects the user belongs to

</td>
  </tr>
  <tr>
    <td width="50%" valign="top">

### 🛡 Authorization (PBAC)

- Central engine, rules stored in JSON
- Human-readable denial reasons returned to the client
- `permissions` flags drive the UI controls
- Invalid policy file stops the app at boot

</td>
    <td width="50%" valign="top">

### ⚙️ Operations and UX

- Request-id tracing, uniform error envelope, `/health`
- Light and dark themes, reduced-motion support
- Focus-trapped modals, skip link, labelled form errors
- Mobile-first layout with a bottom navigation bar

</td>
  </tr>
</table>

### Intended users

Small teams and individuals who want a simple board for planning work. There are two effective roles, decided **per project** rather than globally: the **owner** (creator of a project) and **members**. Within a task, the **creator** and the **assignee** have extra rights.

---

<a id="stack"></a>

## 🧰 2. Technology stack

### Backend

| Technology | Use |
| :-- | :-- |
| **Python 3.11+** | Language |
| **FastAPI** | HTTP API, dependency injection, OpenAPI / Swagger |
| **Pydantic v2** and **pydantic-settings** | Request and response schemas, validation, configuration from the environment |
| **SQLAlchemy 2.x** | ORM (typed `Mapped` models, `select()` style) |
| **PostgreSQL** | Database, accessed through **psycopg 3** (`postgresql+psycopg`) |
| **Alembic** | Schema migrations |
| **JWT (PyJWT)** | Signed access tokens (HS256 by default) |
| **bcrypt** | Password hashing |
| **Uvicorn** | ASGI server |
| **Pytest** | Automated tests |
| **Docker / Docker Compose** | Containerised run of the whole stack |

### Frontend

| Technology | Use |
| :-- | :-- |
| **React 18+** (StrictMode, lazy routes) | UI |
| **React Router** | Routing, protected and public-only routes |
| **Vite** | Dev server and build |
| **Tailwind CSS v4** | Styling, design tokens, light and dark themes |
| **Axios** | HTTP client with request and response interceptors |
| **Inter** (Google Fonts) | Typography |
| **Vercel** | Front-end hosting (`/api` is proxied to the back end) |

---

<a id="architecture"></a>

## 🏛 3. Architecture overview

```mermaid
flowchart LR
    user(["👤 User"]) ==> web

    subgraph web["🖥 React app · Vite"]
        direction TB
        ui["Pages and components"]
        cache["Auth context<br/>useFetch cache"]
        http["Axios client"]
        ui --> cache --> http
    end

    subgraph api["⚡ FastAPI · Uvicorn"]
        direction TB
        router["Routers<br/>JWT check"]
        service["Services<br/>business rules"]
        pbac["PBAC engine<br/>authorize · can"]
        router --> service --> pbac
    end

    subgraph store["🗄 Data and rules"]
        direction TB
        pg[("🐘 PostgreSQL<br/>Alembic migrations")]
        policy[("📜 policies.json<br/>authorization rules")]
    end

    web ==>|"REST · JSON<br/>Bearer JWT"| api
    api ==>|"SQLAlchemy<br/>loads rules at boot"| store

    classDef who fill:#1272db,stroke:#0e66c4,color:#ffffff
    classDef fe fill:#ffffff,stroke:#1272db,color:#041e49
    classDef be fill:#ffffff,stroke:#17692d,color:#0a2e14
    classDef db fill:#ffffff,stroke:#5b4fd6,color:#1f1a5c
    class user who
    class ui,cache,http fe
    class router,service,pbac be
    class pg,policy db

    style web fill:#e8f1ff,stroke:#1272db,stroke-width:2px,color:#041e49
    style api fill:#e4f6ea,stroke:#17692d,stroke-width:2px,color:#0a2e14
    style store fill:#efecff,stroke:#5b4fd6,stroke-width:2px,color:#1f1a5c
```

### Frontend architecture

<details>
<summary><b>📁 Expand the frontend tree</b></summary>

```text
src/
├── main.jsx            Provider tree: ErrorBoundary → Router → Toast → Auth → App
├── App.jsx             Routes, ProtectedRoute, PublicOnlyRoute, lazy routes with chunk-reload recovery
├── utils.js            Constants, formatting, validation, storage, query cache
├── hooks.js            useFetch, useAction, useForm, usePage, useDebounce, useTheme, useAuth, useToast
├── global.css          Tailwind v4 theme tokens (dark and light), shared component classes
├── context/            AuthContext (session), ToastContext (notifications)
├── services/api.js     Axios instance and API modules (auth, projects, tasks, dashboard)
├── layout/             Public shell, dashboard shell (sidebar, mobile nav, bottom nav)
├── pages/              Home, auth pages, dashboard, projects, project details, tasks, task detail
└── components/         common/ (inputs, modal, badges, pagination…), project/, projectdetails/
```

</details>

**Routing.** Public routes use the marketing shell, `/login` and `/register` are public-only (signed-in users are redirected), and everything under the dashboard shell is protected. Pages are lazy-loaded; a failed chunk load triggers one automatic reload.

**Data fetching.** `useFetch(key, fetcher)` is a small stale-while-revalidate hook on top of `queryCache`: entries live for 5 minutes, are fresh for 15 seconds, the cache holds at most 60 entries, and requests are aborted on unmount or key change. Mutations call `refreshProjects()` or `refreshTasks()`, which invalidate related keys by name, and every mounted `useFetch` subscribed to those keys silently refetches.

**Permissions in the UI.** The server returns `permissions` flags (`can_update`, `can_delete`, `can_manage_members`, `can_create_task`) with every project and task. The UI only shows controls the user may use, but the server remains the authority and re-checks every request.

**Accessibility and UX.** Focus-trapped modals, skip link, `aria-*` on forms, reduced-motion support and mobile-first layouts.

### Backend architecture

<details>
<summary><b>📁 Expand the backend tree</b></summary>

```text
backend/app/
├── main.py             App factory, middleware, exception handlers, /health
├── core/
│   ├── config.py           Settings from environment (pydantic-settings)
│   ├── security.py         Hashing, JWT creation and verification, CurrentUser dependency
│   ├── authorization.py    PBAC engine: predicates, policy loading, authorize(), can()
│   ├── exceptions.py       AppError hierarchy (400/401/403/404/409/422)
│   └── policies.json       Authorization rules (data, not code)
├── database/           Engine, session dependency (DbSession), declarative Base
├── models/             SQLAlchemy models
├── schemas/            Pydantic request and response models, response envelope
├── routers/            Thin HTTP layer: auth, projects, tasks, dashboard
└── services/           Business logic: AuthService, ProjectService, TaskService, DashboardService
```

</details>

- **Layering.** Routers validate input and call a service; services hold business rules and call `authorize()`; models know nothing about HTTP.
- **Uniform responses.** Success: `{"success": true, "message": "...", "data": ...}`. Failure: `{"success": false, "message": "...", "code": "...", "errors": [...]}`. Validation errors, HTTP errors, policy denials, integrity errors and unexpected errors all pass through the same handlers.
- **Start-up checks.** The lifespan hook loads and validates `policies.json` (a malformed policy stops the app at boot, not on the first request) and pre-computes the timing-attack dummy hash.
- **Observability.** Each request gets an `X-Request-ID` (client-supplied if well-formed, otherwise generated), returned in the response and written to the access log with its duration.

```mermaid
flowchart LR
    req(["📨 Request"]) --> mw["<b>1 · Middleware</b><br/>request id · CORS"]
    mw --> rt["<b>2 · Router</b><br/>validate input<br/>verify JWT"]
    rt --> sv["<b>3 · Service</b><br/>load resource<br/>scoped by membership"]
    sv --> pb["<b>4 · PBAC</b><br/>authorize<br/>action on resource"]
    pb --> db[("<b>5 · PostgreSQL</b><br/>write changes")]
    db --> ok(["✅ 2xx<br/>success envelope"])

    rt -.-> e1(["⛔ 401 · 422"])
    sv -.-> e2(["⛔ 404"])
    pb -.-> e3(["⛔ 403 · 422"])

    classDef step fill:#e8f1ff,stroke:#1272db,color:#041e49
    classDef pbac fill:#fff1d6,stroke:#8f5300,color:#3d2400
    classDef data fill:#efecff,stroke:#5b4fd6,color:#1f1a5c
    classDef good fill:#e4f6ea,stroke:#17692d,color:#0a2e14
    classDef bad fill:#fde8e6,stroke:#b3261b,color:#410e0b
    class req,mw,rt,sv step
    class pb pbac
    class db data
    class ok good
    class e1,e2,e3 bad
```

### Database architecture

- PostgreSQL with SQLAlchemy 2.x models; all schema changes go through Alembic migrations.
- Referential integrity is enforced in the database with foreign keys and explicit `ON DELETE` rules (`CASCADE`, `RESTRICT`, `SET NULL`).
- Task `status` and `priority` are stored as strings with named `CHECK` constraints (`status_valid`, `priority_valid`), which are easier to migrate than native PostgreSQL enums.
- Indexes cover every foreign key and the common filter columns (`status`, `priority`).
- Timestamps are timezone-aware (`timestamptz`).

The full schema is in [section 4](#database).

### Authentication workflow

```mermaid
sequenceDiagram
    autonumber
    participant B as 🌐 Browser
    participant A as ⚡ API
    participant D as 🐘 Database

    rect rgba(18, 114, 219, 0.14)
    Note over B,D: 🔑 Sign in
    B->>A: POST /auth/login
    A->>D: find user, verify bcrypt hash
    A-->>B: JWT (30 min) and user
    end

    rect rgba(23, 105, 45, 0.14)
    Note over B,D: 🔁 Every request
    B->>A: Authorization header with Bearer JWT
    A->>D: token revoked? user active?
    A-->>B: 200 or 401
    end

    rect rgba(143, 83, 0, 0.14)
    Note over B,D: ⏳ Stay signed in
    B->>A: POST /auth/refresh (under 10 min left)
    A-->>B: new JWT, same auth_time
    end

    rect rgba(179, 38, 27, 0.14)
    Note over B,D: 🚪 Sign out
    B->>A: POST /auth/logout
    A->>D: save jti as revoked
    A-->>B: 200, old token now rejected
    end
```

1. **Register**: `POST /api/auth/register` validates the input (name 2–100 characters; password 8–72 bytes containing a letter and a digit), checks the e-mail is unused and stores a bcrypt hash. The front end then logs the user in automatically.
2. **Login**: `POST /api/auth/login` verifies the password. A dummy hash is verified when the e-mail does not exist, so response time does not reveal which e-mails are registered. On success the server returns a JWT with the claims `sub`, `iat`, `exp` (30 minutes by default), `jti`, `type=access` and `auth_time`.
3. **Storage.** The front end stores the token in `localStorage` (key `pm:v1:token`) and sends it as `Authorization: Bearer <token>`. The Axios interceptor refuses to attach it to any origin other than the configured API origin.
4. **Verification on every request.** `CurrentUser` decodes the token (signature, required claims, expiry with 10 s leeway, `type == access`), rejects it if its `jti` is in `revoked_tokens`, and loads the user, who must still exist and be active.
5. **Sliding refresh.** While the user is active, the front end calls `POST /api/auth/refresh` once less than 10 minutes remain on the token. The new token keeps the original `auth_time`, and refreshing stops once the session reaches `MAX_SESSION_MINUTES` (default 12 hours), after which the user must log in again.
6. **Idle timeout.** After 30 minutes without activity the front end signs the user out and revokes the token. Idle users are never refreshed.
7. **Logout**: `POST /api/auth/logout` stores the token's `jti` in `revoked_tokens` until it would have expired; expired rows are purged on later logouts.
8. **401 handling.** A 401 on a normal request does not immediately clear the session. The client re-verifies with `/auth/me` and only signs out if that also returns 401 for the same token. Sign-in, sign-out and token changes are synchronised across tabs through the `storage` event.

### Authorization workflow

Authorization is separate from authentication. Once the user is identified, each service calls `authorize(user, "<action>", resource, changes=...)`. The engine looks up the policy, evaluates its conditions against the user, the resource and any proposed changes, and returns allow or deny with reasons. The full decision process is described in [section 5](#pbac).

### API integration

- `services/api.js` creates one Axios instance (`baseURL` = `VITE_API_URL`, default `/api` in production and `http://localhost:8000/api` in development, 15 s timeout).
- A request interceptor attaches the bearer token and blocks untrusted or downgraded (HTTP from HTTPS) URLs. A response interceptor converts every failure into an `ApiError` carrying `status`, `code`, `fieldErrors` (per-field messages) and `reasons` (policy messages).
- Responses are unwrapped from the `{success, data}` envelope. Empty query values are dropped, and ids are validated before they are placed in URLs.
- In production the front end calls `/api/*` on its own origin, which must be proxied or rewritten to the back end (for example with a Vercel rewrite). If the API is served from a different origin, add that front-end origin to `CORS_ALLOWED_ORIGINS`.

---

<a id="database"></a>

## 🗃 4. Database schema

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : "owns"
    USERS ||--o{ PROJECT_MEMBERS : "joins"
    PROJECTS ||--o{ PROJECT_MEMBERS : "has"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "creates"
    USERS |o--o{ TASKS : "is assigned"
    USERS ||--o{ REVOKED_TOKENS : "revokes"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        bool is_active
    }
    PROJECTS {
        int id PK
        string name
        int owner_id FK
    }
    PROJECT_MEMBERS {
        int id PK
        int project_id FK
        int user_id FK
        datetime joined_at
    }
    TASKS {
        int id PK
        string title
        string status
        string priority
        datetime due_date
        int project_id FK
        int created_by FK
        int assignee_id FK
    }
    REVOKED_TOKENS {
        string jti PK
        int user_id FK
        datetime expires_at
    }
```

### `users`

| Column | Type | Notes |
| :-- | :-- | :-- |
| `id` | integer PK | |
| `name` | varchar(100) | |
| `email` | varchar(255) | **unique** index `ix_users_email`; stored lower-case |
| `password_hash` | varchar(255) | bcrypt |
| `is_active` | boolean | default `true`; inactive users cannot authenticate |
| `created_at`, `updated_at` | timestamptz | timestamp mixin |

### `projects`

| Column | Type | Notes |
| :-- | :-- | :-- |
| `id` | integer PK | |
| `name` | varchar(120) | 3–120 characters (API-validated) |
| `description` | text, nullable | up to 2000 characters (API-validated) |
| `owner_id` | FK → `users.id` | `ON DELETE RESTRICT`, indexed; a user who owns projects cannot be deleted |
| `created_at`, `updated_at` | timestamptz | |

### `project_members`

| Column | Type | Notes |
| :-- | :-- | :-- |
| `id` | integer PK | |
| `project_id` | FK → `projects.id` | `ON DELETE CASCADE` |
| `user_id` | FK → `users.id` | `ON DELETE CASCADE`, indexed |
| `joined_at` | timestamptz | default `now()` |
| | | **unique** (`project_id`, `user_id`) |

### `tasks`

| Column | Type | Notes |
| :-- | :-- | :-- |
| `id` | integer PK | |
| `project_id` | FK → `projects.id` | `ON DELETE CASCADE`, indexed |
| `title` | varchar(200) | |
| `description` | text, nullable | up to 5000 characters (API-validated) |
| `created_by` | FK → `users.id` | `ON DELETE RESTRICT`, indexed |
| `assignee_id` | FK → `users.id`, nullable | `ON DELETE SET NULL`, indexed |
| `priority` | varchar(20) | `CHECK` in (`Low`, `Medium`, `High`), default `Medium`, indexed |
| `status` | varchar(20) | `CHECK` in (`Todo`, `In Progress`, `Completed`), default `Todo`, indexed |
| `due_date` | timestamptz, nullable | |
| `created_at`, `updated_at` | timestamptz | |

### `revoked_tokens` (supporting table)

| Column | Type | Notes |
| :-- | :-- | :-- |
| `jti` | varchar(36) PK | the token's unique id |
| `user_id` | FK → `users.id` | `ON DELETE CASCADE` |
| `expires_at` | timestamptz | indexed; rows are purged shortly after this time |
| `revoked_at` | timestamptz | default `now()` |

### Relationships explained

- **Ownership.** A project has exactly one owner (`projects.owner_id`). Ownership is a single column, never inferred from membership.
- **Membership.** `project_members` is the many-to-many link between users and projects. It is the basis of both visibility and task access: `visible_project_ids(user)` is a sub-query on this table, and every list query is scoped by it.
- **Tasks belong to one project** and are deleted with it. A task records its creator and optionally an assignee. The rule "the assignee must be a project member" is a business rule enforced in the service layer, because it depends on live membership data.
- **Deleting users** is restricted while they own projects or created tasks, which protects history. A deleted assignee simply leaves the task unassigned (`SET NULL`).

---

<a id="pbac"></a>

## 🛡 5. PBAC implementation

### 5.1 Why PBAC

The rules in this application depend on **relationships and state**, not on a global role:

- "owner of *this* project";
- "creator or assignee of *this* task";
- "task is currently `Todo`";
- "the task would have an assignee and a description *after* this change".

A role-based system (admin / user) cannot express these without hard-coding per-resource checks. PBAC evaluates a named **policy** against the *subject* (the user), the *resource* (project or task) and the *proposed change*.

| | Role-based (RBAC) | Policy-based (this project) |
| :-- | :-- | :-- |
| Question asked | "What is this user's role?" | "May **this user** do **this action** to **this resource** in **this state**?" |
| Per-project owner rights | Needs extra per-resource code | One predicate: `is_project_owner` |
| Rules about resource state | Not expressible | `task_status_is`, `task_required_fields_filled` |
| Rules about the proposed change | Not expressible | `ctx.effective(field)` |
| Where rules live | Scattered `if` statements | One file: `policies.json` |

This gives:

- **One place to read, audit and change rules**: `policies.json`.
- **No duplicated checks**: routers and services never decide permissions themselves.
- **Explainable denials**: each failed condition carries a human-readable reason that reaches the client.
- **Tunable without code changes**: for example, adding `due_date` to the completion policy's `fields` list tightens the rule.

### 5.2 How the central authorization layer works

Everything lives in `app/core/authorization.py`:

| Piece | Responsibility |
| :-- | :-- |
| `PREDICATES` | Registry of small, pure functions (`is_project_member`, `is_project_owner`, `is_task_creator`, `is_task_assignee`, `task_status_is`, `task_has_assignee`, `task_required_fields_filled`). Each receives a `PolicyContext` and returns `True` or `False`. |
| `PolicyContext` | Carries the `user`, the `resource`, the proposed `changes` and a list of `notes`. `ctx.project` works for both projects and tasks. `ctx.effective(field)` returns the **proposed** value if the field is being changed, otherwise the stored one. |
| `PolicyEngine` | Loads `policies.json`, validates it and evaluates policies. Returns a `Decision(allowed, reasons)`. |
| `authorize(user, action, resource, changes=...)` | Used by services for enforcement. Raises on denial. |
| `can(user, action, resource)` | Same decision, returned as a boolean. Used to build the `permissions` flags sent to the UI. |
| `visible_project_ids(user)` | Query-level scoping: returns a sub-query of the projects the user belongs to. |

**Decision process for one request**

```mermaid
flowchart TD
    A["Service loads the resource<br/>and calls authorize(user, action, resource, changes)"] --> B["Look up the policy by action name"]
    B --> C{"Policy exists?"}
    C -->|no| E["PolicyConfigurationError<br/>fails loudly, never silently allows"]
    C -->|yes| D{"Resource type matches<br/>the policy?"}
    D -->|no| E
    D -->|yes| F["Build PolicyContext<br/>user · resource · changes"]
    F --> G["Evaluate the condition tree"]
    G --> H{"Allowed?"}
    H -->|yes| OK["Return, the service continues"]
    H -->|no| L["Log a warning<br/>user id · action · resource · reasons"]
    L --> M{"policy.on_deny"}
    M -->|forbidden| N["403 POLICY_DENIED"]
    M -->|unprocessable| O["422 POLICY_VIOLATION"]

    classDef ok fill:#dcf5e3,stroke:#17692d,color:#0a2e14
    classDef err fill:#f9dedc,stroke:#b3261b,color:#410e0b
    classDef step fill:#d3e3fd,stroke:#1272db,color:#041e49
    class OK ok
    class E,N,O err
    class A,B,F,G,L step
```

1. A service loads the resource (a project or a task) and calls `authorize(user, "task:update", task)`.
2. The engine looks up the policy by action name and fails with a configuration error if none exists.
3. It checks the resource type matches the policy (`task:create` expects a `Project`, `task:update` expects a `Task`), so a wiring mistake fails loudly.
4. It builds a `PolicyContext` and evaluates the condition tree:
   - **`all`** node: every child is evaluated (no short-circuit), so *all* failing reasons are collected and the user sees everything that needs fixing at once.
   - **`any`** node: passes when at least one child passes. If none do, the node's own `reason` is reported instead of the individual child failures.
   - **`predicate`** leaf: calls the registered function with the optional `args`, applies `negate` if present, and records the leaf's `reason` (or a default message) on failure.
5. The result is a `Decision`. If it is a denial, a warning is logged with the user id, action, resource and reasons, and an exception is raised according to the policy's `on_deny`.

**Start-up validation.** `PolicyEngine.from_file` rejects unknown resources, unknown predicate names, nodes that are not exactly one of `all` / `any` / `predicate`, and empty `all` / `any` lists. The engine is built during application start-up, so an invalid `policies.json` prevents the app from booting.

### 5.3 How policies are organised

Each action is one entry in `policies.json`, named `resource:verb`:

```json
"task:delete": {
  "resource": "task",
  "description": "A task may only be deleted if its status is Todo AND the requester is the project owner.",
  "on_deny": "forbidden",
  "deny_message": "You are not allowed to delete this task.",
  "conditions": {
    "all": [
      { "predicate": "task_status_is", "args": { "status": "Todo" },
        "reason": "Only tasks in 'Todo' status can be deleted." },
      { "predicate": "is_project_owner",
        "reason": "Only the project owner can delete tasks." }
    ]
  }
}
```

| Field | Meaning |
| :-- | :-- |
| `resource` | `project` or `task`: the type of object the policy is evaluated against |
| `on_deny` | `forbidden` (HTTP 403, an actor problem) or `unprocessable` (HTTP 422, a state or data problem) |
| `deny_message` | Top-level message returned to the client |
| `conditions` | Tree of `all` / `any` / `predicate` nodes; predicates accept `args` and `negate` |
| `reason` | Per-condition explanation, surfaced in the `errors` array |

### 5.4 The seven mandatory rules and how each is implemented

The nine policy entries below implement seven business rules (rules 1 and 2 each cover more than one action).

| # | Rule | Policy action(s) | Conditions | Enforced where | On deny |
| :-: | :-- | :-- | :-- | :-- | :-: |
| 1 | Only project members can view a project and its tasks | `project:view`, `task:view` | `is_project_member` | Project and task reads. List queries are additionally scoped with `visible_project_ids(user)`, so non-member data is never even selected | 403 `POLICY_DENIED` |
| 2 | Only the project owner can update or delete a project | `project:update`, `project:delete` | `is_project_owner` | `ProjectService` | 403 |
| 3 | Only the project owner can add or remove members | `project:manage_members` | `is_project_owner` | `ProjectService` | 403 |
| 4 | Only project members can create tasks | `task:create` | `is_project_member` (the resource is the **project**) | `TaskService.create_task` | 403 |
| 5 | A task can be updated only by its creator or its assignee | `task:update` | `all`: `is_project_member` AND `any`(`is_task_creator`, `is_task_assignee`) | `TaskService.update_task` | 403 |
| 6 | A task can be deleted only by the project owner, and only while its status is `Todo` | `task:delete` | `all`: `task_status_is(Todo)` AND `is_project_owner` | `TaskService.delete_task` | 403 |
| 7 | A task can be marked `Completed` only if it has an assignee and its required fields are filled in | `task:complete` | `all`: `task_has_assignee` AND `task_required_fields_filled(fields=[title, description])` | `TaskService.update_task`, whenever the resulting status is `Completed` | 422 `POLICY_VIOLATION` |

Notes on the interesting cases:

- **Rule 5 combines `all` and `any`.** The user must still be a project member (so a removed assignee loses access), *and* be the creator or the assignee. The `any` node carries one clear reason, "Only the task creator or the current assignee can update this task.", instead of two confusing leaf messages.
- **Rule 6 mixes resource state and relationship.** `task_status_is` reads the stored status; `is_project_owner` reads the task's project.
- **Rule 7 evaluates the proposed state.** `ctx.effective("assignee_id")` and `ctx.effective("description")` read the *incoming* values first. A single request that sets the assignee, writes a description and changes the status to `Completed` is therefore judged on the final result. Missing fields are listed in the response, for example `Missing required fields: description`. Because the check runs whenever the *resulting* status is `Completed`, editing an already-completed task cannot remove its assignee or description.
- **The assignee-membership rule is not a policy.** `TaskService._ensure_assignable` checks it separately (422 `ASSIGNEE_NOT_MEMBER`), under a row lock on the project, because it depends on live membership data and must be race-free.

### 5.5 How unauthorized requests are handled

| Situation | Status | `code` | Details |
| :-- | :-: | :-- | :-- |
| Missing, invalid, expired or revoked token, inactive user | **401** | `AUTHENTICATION_REQUIRED`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_REVOKED` | `WWW-Authenticate: Bearer` header |
| Authenticated but the policy denies (`on_deny: forbidden`) | **403** | `POLICY_DENIED` | `errors` lists the failed conditions |
| The policy denies because of the task's state (`on_deny: unprocessable`) | **422** | `POLICY_VIOLATION` | `errors` lists what to fix |
| Resource does not exist | **404** | `NOT_FOUND` | |

<details>
<summary><b>📨 Example: completing a task with no assignee and no description</b></summary>

<br />

```json
{
  "success": false,
  "message": "This task cannot be marked as Completed yet.",
  "code": "POLICY_VIOLATION",
  "errors": [
    { "field": null, "message": "A task must have an assignee before it can be completed." },
    { "field": null, "message": "All required task information must be filled in before completion." },
    { "field": null, "message": "Missing required fields: description" }
  ]
}
```

</details>

Every denial is also logged: `authorization denied user_id=… action=… resource=task:12 reasons=[…]`.

On the client, `ApiError` exposes these messages as `reasons`, and the toast shows them. Controls are hidden when the server says the user lacks permission (`permissions.can_update`, etc.), but this is a convenience only: the server rechecks every request.

### 5.6 Adding or changing a rule

- **Change a rule's wording or fields**: edit `policies.json`. No code change is needed.
- **Add a new action**: add a policy entry, then call `authorize(user, "<action>", resource)` in the service.
- **Add a new kind of condition**: write a predicate `fn(ctx, **args) -> bool`, register it in `PREDICATES`, and reference it by name in JSON.

---

<a id="install"></a>

## 🚀 6. Installation instructions

**Prerequisites:** Git, Python 3.11+, Node.js 20+, PostgreSQL 14+.

### 6.1 Clone the repository

```bash
git clone <repository-url>
cd <repository-folder>
```

### 6.2 Configure environment variables

```bash
cp backend/.env.example backend/.env           # then edit the values
cp frontend/.env.example frontend/.env         # optional for local development
```

Generate a strong secret:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

See [section 9](#env) for every variable.

### 6.3 Install backend dependencies

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 6.4 Install frontend dependencies

```bash
cd frontend
npm install
```

### 6.5 Configure PostgreSQL

```sql
-- psql -U postgres
CREATE USER pm_user WITH PASSWORD '<choose-a-password>';
CREATE DATABASE project_manager OWNER pm_user;
```

Then set, in `backend/.env`:

```dotenv
DATABASE_URL=postgresql://pm_user:<choose-a-password>@localhost:5432/project_manager
```

`postgresql://` and `postgres://` are rewritten automatically to the `psycopg` v3 driver.

### 6.6 Run database migrations

```bash
cd backend                          # venv active
alembic upgrade head
```

### 6.7 Start the backend

```bash
uvicorn app.main:app --reload --port 8000
```

The API is at <http://localhost:8000>, Swagger UI at <http://localhost:8000/docs> and the health check at <http://localhost:8000/health>.

### 6.8 Start the frontend

```bash
cd frontend
npm run dev
```

Open <http://localhost:5173>. In development the front end talks to `http://localhost:8000/api` automatically, and the default `CORS_ALLOWED_ORIGINS` already allows `http://localhost:5173`.

Create an account on the Register page and sign in to start.

---

<a id="docker"></a>

## 🐳 7. Docker instructions

Start the whole stack (PostgreSQL, back end, front end) with Docker Compose:

```bash
cp backend/.env.example backend/.env      # set SECRET_KEY and database credentials
docker compose up --build
```

Run in the background with `docker compose up -d --build`, and stop with `docker compose down` (add `-v` to also delete the database volume).

If your compose file does not apply migrations when the back-end container starts, run them once:

```bash
docker compose exec backend alembic upgrade head
```

```mermaid
flowchart LR
    B(["🌐 Browser"]) -->|"localhost:5173"| FE["<b>frontend</b><br/>Vite · React"]
    B -->|"localhost:8000/docs"| BE
    FE -->|"/api"| BE["<b>backend</b><br/>FastAPI · Uvicorn"]
    BE -->|"5432"| PG[("<b>postgres</b><br/>PostgreSQL")]
    PG --- VOL[("named volume<br/>database files")]

    classDef fe fill:#d3e3fd,stroke:#1272db,color:#041e49
    classDef be fill:#dcf5e3,stroke:#17692d,color:#0a2e14
    classDef db fill:#ede9ff,stroke:#5b4fd6,color:#1f1a5c
    class FE fe
    class BE be
    class PG,VOL db
```

| Service | Local URL |
| :-- | :-- |
| Frontend | <http://localhost:5173> |
| Backend API | <http://localhost:8000> |
| Swagger UI | <http://localhost:8000/docs> |
| ReDoc | <http://localhost:8000/redoc> |
| Health check | <http://localhost:8000/health> |
| PostgreSQL | `localhost:5432` |

Useful commands: `docker compose logs -f backend` and `docker compose exec backend pytest`.

---

<a id="api"></a>

## 📚 8. API documentation

| Interface | URL |
| :-- | :-- |
| **Swagger UI** | <http://localhost:8000/docs> |
| **ReDoc** | <http://localhost:8000/redoc> |
| **OpenAPI JSON** | <http://localhost:8000/openapi.json> |

> [!TIP]
> In Swagger UI, call `POST /api/auth/login`, click **Authorize** and paste the `access_token` to try protected endpoints.

### Endpoints

**Auth**

| Method | Path | Description |
| :-: | :-- | :-- |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Obtain a JWT access token |
| POST | `/api/auth/refresh` | Exchange a still-valid token for a fresh one (sliding session, capped by `MAX_SESSION_MINUTES`) |
| POST | `/api/auth/logout` | Revoke the presented token |
| GET | `/api/auth/me` | Current user |

**Projects**

| Method | Path | Description |
| :-: | :-- | :-- |
| POST | `/api/projects` | Create a project (the creator becomes owner) |
| GET | `/api/projects` | List projects you belong to (`search`, `page`, `limit` ≤ 100, default 12) |
| GET | `/api/projects/{id}` | Details with members, permissions and task summary |
| PUT | `/api/projects/{id}` | Update (owner only) |
| DELETE | `/api/projects/{id}` | Delete with all tasks (owner only) |
| GET | `/api/projects/{id}/members` | List members |
| POST | `/api/projects/{id}/members` | Add by `user_id` **or** `email` (owner only) |
| DELETE | `/api/projects/{id}/members/{user_id}` | Remove a member; their open tasks are unassigned (owner only) |

**Tasks**

| Method | Path | Description |
| :-: | :-- | :-- |
| POST | `/api/projects/{id}/tasks` | Create a task (members only; always starts as `Todo`) |
| GET | `/api/projects/{id}/tasks` | Tasks of one project |
| GET | `/api/tasks` | Tasks across all accessible projects |
| GET | `/api/tasks/{id}` | Task details |
| PUT / PATCH | `/api/tasks/{id}` | Partial update of the supplied fields (creator or assignee) |
| DELETE | `/api/tasks/{id}` | Delete (owner only, status must be `Todo`) |

Task list query parameters: `search`, `status` (`Todo` \| `In Progress` \| `Completed`), `priority` (`Low` \| `Medium` \| `High`), `assignee_id`, `assigned_to_me`, `project_id` (on `/api/tasks`), `page`, `limit` (≤ 100, default 10), `sort_by` (`created_at` \| `updated_at` \| `due_date` \| `title`) and `order` (`asc` \| `desc`). Tasks without a due date always sort last.

**Dashboard and health**

| Method | Path | Description |
| :-: | :-- | :-- |
| GET | `/api/dashboard/stats` | Totals, status breakdown, overdue count, recent projects and tasks (scoped to your projects) |
| GET | `/health` | Liveness and database connectivity (503 if the database is unreachable) |

### Response format

```json
{ "success": true, "message": "Success", "data": { } }
```

Paginated lists return `data: { items, page, limit, total, pages }`.

### Error codes

| Status | Codes |
| :-: | :-- |
| 400 | `BAD_REQUEST` |
| 401 | `AUTHENTICATION_REQUIRED`, `INVALID_CREDENTIALS`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `TOKEN_REVOKED`, `SESSION_EXPIRED` |
| 403 | `POLICY_DENIED` |
| 404 | `NOT_FOUND` |
| 409 | `EMAIL_ALREADY_REGISTERED`, `CONFLICT` |
| 422 | `VALIDATION_ERROR`, `POLICY_VIOLATION`, `ASSIGNEE_NOT_MEMBER` |
| 500 / 503 | `INTERNAL_ERROR`, `DATABASE_ERROR`, `SERVICE_UNAVAILABLE` |

---

<a id="env"></a>

## 🔑 9. Environment variables

> [!IMPORTANT]
> No real secrets belong in the repository. Commit only `.env.example` with placeholders.

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
| :-- | :-: | :-- | :-- |
| `DATABASE_URL` | ✅ | none | PostgreSQL URL, e.g. `postgresql://USER:PASSWORD@HOST:5432/DBNAME` |
| `SECRET_KEY` | ✅ | none | JWT signing key, at least 16 characters. In production it must be at least 32 characters and must not start with `change-me` or `dev-only`, otherwise the app refuses to start |
| `ENVIRONMENT` | ➖ | `development` | `development`, `testing` or `production` |
| `LOG_LEVEL` | ➖ | `INFO` | Python logging level |
| `JWT_ALGORITHM` | ➖ | `HS256` | `HS256`, `HS384` or `HS512` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | ➖ | `30` | Lifetime of each access token |
| `MAX_SESSION_MINUTES` | ➖ | `720` | Absolute session cap; refresh is refused after this |
| `BCRYPT_ROUNDS` | ➖ | `12` | bcrypt cost (4–15) |
| `DB_POOL_SIZE` | ➖ | `10` | SQLAlchemy connection pool size |
| `DB_MAX_OVERFLOW` | ➖ | `20` | Extra connections allowed above the pool size |
| `CORS_ALLOWED_ORIGINS` | ➖ | `http://localhost:5173` | Comma-separated list of allowed front-end origins |
| `POLICY_FILE` | ➖ | `app/core/policies.json` | Path to the authorization policy file |
| `APP_NAME`, `APP_VERSION` | ➖ | `Project Management API`, `1.0.0` | Shown in OpenAPI and `/health` |

<sub>✅ Required &nbsp;·&nbsp; ➖ Optional</sub>

### Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
| :-- | :-: | :-- | :-- |
| `VITE_API_URL` | ➖ | `http://localhost:8000/api` in dev, `/api` in production | Base URL of the API |

> [!TIP]
> `VITE_*` values are inlined at build time, so rebuild or redeploy after changing them.

### Docker / PostgreSQL container

| Variable | Description |
| :-- | :-- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Credentials and database name for the PostgreSQL container. They must match `DATABASE_URL` |

<details>
<summary><b>📄 Example <code>backend/.env.example</code></b></summary>

<br />

```dotenv
ENVIRONMENT=development
DATABASE_URL=postgresql://pm_user:<password>@localhost:5432/project_manager
SECRET_KEY=<generate-a-long-random-value>
ACCESS_TOKEN_EXPIRE_MINUTES=30
MAX_SESSION_MINUTES=720
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

</details>

---

<a id="tests"></a>

## 🧪 10. Testing instructions

### Install test dependencies

```bash
cd backend
source .venv/bin/activate
pip install -r requirements.txt
pip install pytest httpx          # skip if already listed in requirements
```

> [!WARNING]
> Use a dedicated, disposable database for tests (set `ENVIRONMENT=testing` and a separate `DATABASE_URL`) so that test data never mixes with development data.

### Run the tests

```bash
pytest                                    # whole suite
pytest -v                                 # verbose
pytest tests/test_tasks.py -k complete    # a subset
```

With Docker: `docker compose exec backend pytest`.

### Scenarios covered

**Authentication**
- Registration succeeds; a duplicate e-mail returns 409; weak or over-long passwords return 422.
- Login succeeds with correct credentials and fails with a wrong password or unknown e-mail (same 401 message).
- A protected endpoint without a token, with a malformed token or with an expired token returns 401.
- After logout the same token is rejected with `TOKEN_REVOKED`.
- Refresh issues a new token and is refused once the session cap is exceeded.

**Projects and members**
- Creating a project makes the creator its owner and a member.
- Only members can view a project; a non-member gets 403.
- Only the owner can update or delete a project, or add and remove members.
- Adding an existing member returns 409; adding an unknown user returns 404.
- Removing a member unassigns their open tasks and reports the count.
- Deleting a project removes its tasks and memberships.

**Tasks and policies**
- Members can create tasks; non-members get 403; new tasks start as `Todo`.
- Only the creator or the assignee can update a task; other members get 403.
- An assignee who is not a project member is rejected with `ASSIGNEE_NOT_MEMBER`.
- Marking a task `Completed` fails with 422 listing the reasons when the assignee or description is missing, and succeeds when both are present (including when set in the same request).
- Only the owner can delete a task, and only while it is `Todo`.

**Listing and dashboard**
- Search (including `%` and `_` treated literally), status, priority and assigned-to-me filters, sorting with undated tasks last, and pagination limits.
- Task and project lists never include data from projects the user does not belong to.
- Dashboard counts match the underlying data, and overdue counts exclude completed tasks.

**Platform**
- `/health` returns `ok`; validation errors use the standard envelope; `X-Request-ID` is echoed.

---

<a id="tradeoffs"></a>

## ⚖️ 11. Assumptions and trade-offs

The brief left these points open. This is what was decided and why.

| Question | Decision | Rationale |
| :-- | :-- | :-- |
| **Is the project owner automatically a member?** | **Yes.** Creating a project also creates the owner's membership row; the owner is labelled "Owner" and cannot be removed. | Visibility and task rules are all expressed through membership, so the owner needs no special-case code path and automatically appears in listings, assignee choices and dashboard counts. |
| **Who can add or remove members?** | **Only the owner** (`project:manage_members`). Members are added by e-mail or user id and must already have an account. | Keeps access control simple and auditable. There is no public user directory, so e-mail lookup avoids exposing other users. |
| **Must assignees belong to the project?** | **Yes**, enforced on create and update (422 `ASSIGNEE_NOT_MEMBER`), checked under a project row lock to avoid a race with member removal. | Prevents assigning work to someone who cannot see it. |
| **Who can edit a task?** | Its **creator or its current assignee**, provided they are still a project member. The owner is *not* given blanket edit rights. | Follows the stated rule literally. The owner can still delete `Todo` tasks and remove members, which unassigns their work. |
| **Who can delete a task?** | **Only the owner, and only while the status is `Todo`.** | Protects work in progress and finished work from accidental deletion. |
| **What is "required task information" for completion?** | An **assignee**, a **title** and a **description**. | The list is configurable in `policies.json` (`task:complete` → `fields`), for example add `due_date`. The check applies whenever the resulting status is `Completed`, so completed tasks cannot later lose this information. |
| **Initial task status** | Always `Todo`; there is no status field on create. | A new task has no assignee or description guarantee, so creating it as `Completed` would bypass the completion policy. |
| **What happens to tasks when a project is deleted?** | **Everything is deleted**: tasks and memberships go with the project (`ON DELETE CASCADE`). Only the owner may delete, and the UI states that this cannot be undone. | Orphaned tasks would be unreachable because access is derived from project membership. |
| **What happens when a member is removed?** | They lose access immediately. Their **open tasks are unassigned** and the response reports how many. Tasks they created remain. | Keeps the board consistent and stops visible work from being stranded on someone who can no longer see it. |
| **How are logout and JWT invalidation handled?** | Stateless JWTs plus a **revocation list** (`revoked_tokens`, keyed by `jti`). Logout revokes the presented token; the client also discards it. Expired entries are purged opportunistically. | Gives real server-side logout without storing every session. **Trade-off:** refreshing does not revoke the previous token (revoking it would sign out other tabs that refresh simultaneously), so an earlier token stays valid until its own 30-minute expiry. |
| **How long do sessions last?** | 30-minute access tokens, refreshed automatically while the user is active, up to a 12-hour absolute cap; the client signs out after 30 minutes idle. | Limits the damage from a stolen token while avoiding sudden sign-outs for active users. |
| **Where is the token stored?** | `localStorage`, sent as a bearer header. | Works across a separate API origin without CSRF protection. **Trade-off:** readable by injected scripts (XSS). The hardening path is a short-lived access token plus a refresh token in an `HttpOnly; Secure; SameSite` cookie. |
| **PUT vs PATCH on tasks** | Both are **partial updates** that change only the supplied fields. | Simpler for clients; the front end uses PATCH. |
| **403 vs 404 for inaccessible resources** | Existing but inaccessible resources return **403**; missing ones return 404. | More helpful messages. **Trade-off:** it reveals that an id exists. |
| **What counts as overdue?** | Not completed, and the due date is before the start of today (UTC). | Tasks due today are not overdue until the day is over. Due dates are picked as dates and stored as UTC midnight. |
| **What is an "active project"?** | A project the user belongs to with at least one non-completed task. | Gives the dashboard a meaningful number without a separate archive flag. |
| **Status names** | API values are `Todo`, `In Progress`, `Completed`; the UI shows "To Do", "In Progress", "Done". | Stable API contract with friendlier display text. |
| **Password rules** | 8–72 bytes, at least one letter and one digit. | bcrypt ignores input beyond 72 bytes, so longer passwords are rejected rather than silently truncated. |
| **Search** | Case-insensitive substring match on title and description, with `%`, `_` and `\` escaped. | Users can search for literal characters, and wildcard injection is avoided. |

### Known limitations and future work

- No e-mail verification, password reset or account deactivation endpoint (the `is_active` flag exists but is only set directly in the database).
- No comments, attachments, activity log or notifications on tasks.
- Roles are per project (owner or member); there is no admin or viewer role.
- Rate limiting and account lock-out are not implemented and would normally be added at a gateway.
- The dashboard idle timer is client-side; the server relies on the 30-minute token lifetime.

---

<div align="center">

<br />

<img src="https://projectmanagementplatform.vercel.app/logo.webp" alt="Project Manager" height="40" />

**[🌐 Open the live app](https://projectmanagementplatform.vercel.app/)** &nbsp;·&nbsp; **[📘 Swagger docs](#api)**

<br />

</div>