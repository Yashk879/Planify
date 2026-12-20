# Planify

**Plan together. Decide together. Make it happen.**

Planify is a collaborative group-planning web application that brings the key parts of organising an outing, trip, dinner, movie, sports activity, or celebration into one place. Instead of coordinating everything across scattered chats, members can join a shared plan, discuss suitable times, suggest places, vote, and work towards a final decision.

Built with **React, Vite, Node.js, Express, PostgreSQL, and Socket.IO**.

> Planify is an evolving project. This README documents the product and architecture based on the current project design. As the implementation changes, keep the diagrams and setup instructions aligned with the source code and database schema.

---

## Contents

- [Overview](#overview)
- [Why Planify](#why-planify)
- [Features](#features)
- [Application walkthrough](#application-walkthrough)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Database design](#database-design)
- [Core workflows](#core-workflows)
- [Place search and pagination](#place-search-and-pagination)
- [Real-time communication](#real-time-communication)
- [Security and access control](#security-and-access-control)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment configuration](#environment-configuration)
- [Development notes](#development-notes)
- [Future improvements](#future-improvements)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

Planning something with a group sounds simple until everyone has a different schedule, a different idea of where to go, and a different opinion about what to do.

Planify is designed to make that process more organised. A user creates a plan, invites other people, and gives the group a shared space to coordinate. Members can contribute rather than relying on one person to collect every response manually.

A plan moves from an initial idea towards a decision through a few connected activities:

1. Create a plan and share an invitation.
2. Let participants join the plan.
3. Coordinate possible dates or time slots.
4. Discover and suggest places.
5. Vote on the available suggestions.
6. Let the plan creator finalise the selected details.

The application uses a React frontend, an Express REST API, PostgreSQL for persistent data, and Socket.IO for real-time updates.

## Why Planify

Group planning often gets fragmented across messaging apps, polls, maps, and separate conversations. Important decisions can get buried, and it becomes difficult to know which option the group actually prefers.

Planify brings those activities together around a shared plan:

- **One shared space:** participants work around the same plan.
- **Distributed participation:** members can contribute time and place suggestions.
- **Visible decisions:** votes make group preferences easier to understand.
- **Controlled finalisation:** the creator retains responsibility for final decisions.
- **Live updates:** relevant changes can be shared with connected plan members.

---

## Features

### Plans and collaboration

- Create plans for different kinds of group activities.
- Support plan categories such as trips, outings, movies, dinners, sports, celebrations, and other activities.
- Track the plan lifecycle with planning, finalised, and cancelled states.
- View plan details and collaborate with other members.

### Invitations and membership

- Invite participants through a shareable invitation link.
- Invitation links are designed with a 24-hour expiry and a maximum of five uses.
- Users who join through an invitation become members of the associated plan.
- Membership and invitation history are represented in the plan experience.

### Availability and time coordination

- Provide time options for participants to coordinate their availability.
- The creator's initial availability setup is limited to a maximum of two options.
- The availability workflow is designed to support member participation and suggested times.
- Availability changes can be shared with connected plan members.

### Place discovery and suggestions

- Search for places using Google Places API (New) when configured.
- Use development mock data when running in development without a Google Places API key.
- Allow each plan member to contribute up to five place suggestions.
- Share suggestions with the plan group.
- Allow members to vote on suggestions.
- Restrict place finalisation to the plan creator.
- Prevent new suggestions and votes after place finalisation.

### Search pagination

- Display search results in pages of ten.
- Mock search results use numeric page-based pagination.
- Google Places pagination uses the `nextPageToken` returned by the API.
- A new search should reset the current page and any cached Google page tokens.

### Notifications and live updates

- Support notifications for relevant plan activity, including membership and plan updates.
- Track read state and unread notification count.
- Use Socket.IO to communicate relevant changes to connected users and plan members.

> **Implementation note:** Availability suggestions, notification coverage, and some real-time behaviours may evolve. Check the current source code for the exact supported actions and event names.

---

## Application walkthrough

The following diagram illustrates the intended user journey through Planify.

```mermaid
flowchart TD
    A([Open Planify]) --> B[Register or log in]
    B --> C[View plans]
    C --> D[Create a plan]
    D --> E[Set plan details]
    E --> F[Generate invitation link]
    F --> G[Share link with participants]
    G --> H[Participants join the plan]
    H --> I[Coordinate availability]
    I --> J[Suggest and vote on places]
    J --> K[Creator reviews group preferences]
    K --> L[Creator finalises the plan]
    L --> M[Members view the confirmed plan]
```

### Typical plan lifecycle

```mermaid
stateDiagram-v2
    [*] --> Planning
    Planning --> Finalised: Creator finalises
    Planning --> Cancelled: Plan is cancelled
    Finalised --> [*]
    Cancelled --> [*]
```

The diagram represents the product lifecycle. The exact transitions and validation rules are enforced by the backend implementation.

---

## Architecture

Planify follows a conventional client-server architecture. The frontend communicates with the backend through HTTP requests and a Socket.IO connection. The backend applies authentication and business rules, reads and writes PostgreSQL data, and communicates with external place-search services when configured.

```mermaid
flowchart TB
    subgraph Client["Client"]
        UI["React + Vite application"]
        Router["React Router"]
        APIClient["Axios API client"]
        SocketClient["Socket.IO client"]
        UI --> Router
        UI --> APIClient
        UI --> SocketClient
    end

    subgraph Server["Node.js / Express backend"]
        HTTP["REST API"]
        Middleware["CORS · Cookie parsing · Authentication"]
        Routes["Route modules"]
        Controllers["Controllers and business logic"]
        SocketServer["Socket.IO server"]
        Pool["PostgreSQL connection pool"]

        HTTP --> Middleware --> Routes --> Controllers
        SocketServer --> Controllers
        Controllers --> Pool
    end

    DB[("PostgreSQL database")]
    Places["Google Places API (New)"]
    Mock["Development mock-place data"]

    APIClient <-->|HTTP + cookies| HTTP
    SocketClient <-->|Real-time events| SocketServer
    Pool <--> DB
    Controllers <-->|Server-side place search| Places
    Controllers --> Mock
```

### Request lifecycle

A typical API request follows this path:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Browser as React application
    participant API as Express API
    participant Auth as Authentication middleware
    participant Controller as Controller
    participant DB as PostgreSQL

    User->>Browser: Performs an action
    Browser->>API: Sends HTTP request
    API->>Auth: Runs route middleware
    Auth->>Auth: Validates session/JWT cookie
    alt Authenticated
        Auth->>Controller: Passes request to controller
        Controller->>DB: Executes query
        DB-->>Controller: Returns data
        Controller-->>API: Builds response
        API-->>Browser: Sends JSON response
        Browser-->>User: Updates the interface
    else Not authenticated
        Auth-->>Browser: Returns an authentication error
    end
```

### Architectural responsibilities

| Layer | Responsibility |
|---|---|
| React UI | Pages, forms, plan views, user interactions, and local UI state |
| React Router | Client-side navigation |
| Axios service layer | Centralised HTTP requests to the backend |
| Express routes | API endpoint definitions and middleware attachment |
| Middleware | Authentication, request-level checks, and cross-origin/cookie handling |
| Controllers | Validation, business rules, database operations, and event emission |
| PostgreSQL | Persistent application data and relationships |
| Socket.IO | Real-time communication with connected clients |
| Google Places API | External place discovery when configured |

---

## Technology stack

| Area | Technology | Purpose |
|---|---|---|
| Frontend | React | Component-based user interface |
| Frontend tooling | Vite | Development server and build tooling |
| Routing | React Router | Client-side navigation |
| HTTP | Axios | Frontend-to-backend API communication |
| Real-time client | Socket.IO Client | Live updates in the browser |
| Backend runtime | Node.js | JavaScript server runtime |
| Backend framework | Express | REST API and middleware |
| Database | PostgreSQL | Relational data persistence |
| Database client | `pg` | PostgreSQL connection pooling and queries |
| Authentication | JSON Web Tokens | Authenticated sessions |
| Password security | bcrypt | Password hashing |
| Real-time server | Socket.IO | Server-client event communication |
| Place discovery | Google Places API (New) | Place search integration |

---

## Database design

Planify uses PostgreSQL because its core data is relational: users create plans, plans have members, invitations belong to plans, and members contribute votes and suggestions.

The diagram below is a **conceptual domain model** based on the application's discussed features. It explains the intended relationships; it is not a claim that the production schema uses these exact table or column names. Always use `backend/src/db/schema.sql` and the actual migrations as the source of truth.

### Conceptual entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ PLANS : creates
    USERS ||--o{ PLAN_MEMBERS : joins
    PLANS ||--o{ PLAN_MEMBERS : has
    PLANS ||--o{ INVITATIONS : provides
    USERS ||--o{ INVITATIONS : creates
    PLANS ||--o{ AVAILABILITY_OPTIONS : offers
    USERS ||--o{ AVAILABILITY_VOTES : submits
    AVAILABILITY_OPTIONS ||--o{ AVAILABILITY_VOTES : receives
    PLANS ||--o{ PLACE_SUGGESTIONS : contains
    USERS ||--o{ PLACE_SUGGESTIONS : suggests
    PLACE_SUGGESTIONS ||--o{ PLACE_VOTES : receives
    USERS ||--o{ PLACE_VOTES : casts
    PLANS ||--o{ NOTIFICATIONS : generates
    USERS ||--o{ NOTIFICATIONS : receives

    USERS {
        uuid id PK
        string name
        string email
        string password_hash
    }

    PLANS {
        uuid id PK
        uuid creator_id FK
        string title
        string category
        string status
        timestamp scheduled_at
    }

    PLAN_MEMBERS {
        uuid plan_id FK
        uuid user_id FK
        timestamp joined_at
    }

    INVITATIONS {
        uuid id PK
        uuid plan_id FK
        uuid created_by FK
        timestamp expires_at
        integer max_uses
        integer use_count
    }

    AVAILABILITY_OPTIONS {
        uuid id PK
        uuid plan_id FK
        timestamp proposed_time
    }

    AVAILABILITY_VOTES {
        uuid id PK
        uuid option_id FK
        uuid user_id FK
    }

    PLACE_SUGGESTIONS {
        uuid id PK
        uuid plan_id FK
        uuid suggested_by FK
        string place_name
        string place_id
    }

    PLACE_VOTES {
        uuid id PK
        uuid suggestion_id FK
        uuid user_id FK
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK
        string type
        boolean is_read
        timestamp created_at
    }
```

### Relationship overview

- A user can create multiple plans.
- A plan can have multiple members; users can participate in multiple plans.
- A plan can have invitation links.
- A plan can offer availability options, with members responding to those options.
- A plan can contain place suggestions submitted by its members.
- Members can vote on place suggestions.
- Notifications are associated with a recipient and may reference a plan.

### Data integrity considerations

The backend/database should enforce the rules that matter to the product:

- A user should not be added to the same plan more than once.
- A member should not be able to cast duplicate votes where only one vote per option is allowed.
- A member's place-suggestion count must respect the per-member limit.
- Invitation expiry and use limits must be checked on the server.
- Only the plan creator can perform creator-only finalisation actions.
- Finalised place decisions must prevent further suggestion/voting mutations where required.
- Multi-step operations should use database transactions where partial completion would leave inconsistent data.

---

## Core workflows

### 1. Invitation and joining

```mermaid
sequenceDiagram
    autonumber
    actor Creator
    actor Invitee
    participant App as Planify frontend
    participant API as Express backend
    participant DB as PostgreSQL

    Creator->>App: Creates a plan
    App->>API: Request invitation link
    API->>DB: Store invitation and limits
    DB-->>API: Invitation created
    API-->>App: Return shareable link
    Creator->>Invitee: Shares invitation link
    Invitee->>App: Opens link and signs in
    App->>API: Request to join using invitation
    API->>DB: Validate expiry and remaining uses
    API->>DB: Add plan membership and update usage
    DB-->>API: Membership saved
    API-->>App: Join result
    App-->>Invitee: Show plan details
```

Invitation policy documented for the project:
- Link expiry: 24 hours.
- Maximum uses per link: 5.

The backend must validate both constraints. The frontend should not be treated as the security boundary.

### 2. Place suggestion and voting

```mermaid
flowchart TD
    A[Member opens plan details] --> B[Search for a place]
    B --> C[Review search results]
    C --> D[Suggest a place]
    D --> E{Has this member reached the limit?}
    E -- Yes --> F[Reject additional suggestion]
    E -- No --> G[Save shared suggestion]
    G --> H[Members vote on suggestions]
    H --> I{Has creator finalised places?}
    I -- No --> H
    I -- Yes --> J[Lock further suggestions and votes]
    J --> K[Show finalised selection]
```

Place suggestion rules:
- Maximum five suggestions per member per plan.
- Suggestions are visible to plan members.
- Members can vote on suggestions.
- The creator is responsible for finalisation.
- New suggestions and votes are blocked after finalisation.

### 3. Availability coordination

```mermaid
flowchart TD
    A[Creator opens availability setup] --> B[Adds up to two initial time options]
    B --> C[Members view available options]
    C --> D[Members vote or respond]
    D --> E[Members may suggest another time]
    E --> F[Suggested time appears with the voting options]
    F --> G[Group reviews responses]
    G --> H[Creator proceeds with plan coordination]
```

This illustrates the intended workflow. Verify the current implementation for the exact availability request format, voting rules, and finalisation behaviour.

---

## Place search and pagination

Planify supports two search paths:

1. **Google Places API (New):** used when the backend has a Google Places API key configured.
2. **Development mock data:** used in development when the Google Places API key is not configured.

The Google API key stays on the backend. It should never be exposed through a frontend environment variable.

### Search flow

```mermaid
flowchart TD
    A[User enters a search query] --> B[React calls place search service]
    B --> C[Express search endpoint]
    C --> D{Development without Google API key?}
    D -- Yes --> E[Search mock-place dataset]
    D -- No --> F[Call Google Places API]
    E --> G[Slice requested page]
    F --> H[Map Google place response]
    G --> I[Return up to ten results]
    H --> I
    I --> J[Render current results]
    J --> K{More results available?}
    K -- Yes --> L[Enable Next]
    K -- No --> M[Disable Next]
    L --> N[Request next page]
    N --> C
```

### Pagination behaviour

| Search source | How the next page is selected |
|---|---|
| Development mock data | Numeric `page` parameter and server-side array slicing |
| Google Places API | `nextPageToken` from the previous response |

The target page size is **10 results**.

For mock data, the backend should return pagination metadata such as:
- `page`
- `pageSize`
- `totalResults`
- `totalPages`
- `hasNextPage`
- `hasPreviousPage`

For Google Places, the response should include:
- `page`
- `pageSize`
- `hasNextPage`
- `hasPreviousPage`
- `nextPageToken`

Google pagination is token-based. Sending `page=2` without the appropriate `pageToken` does not request Google's second page. The frontend should retain the token required for each page and reset token history whenever the search query changes.

---

## Real-time communication

Planify uses Socket.IO alongside its REST API.

REST endpoints handle operations such as creating plans, joining plans, submitting suggestions, and recording votes. Socket.IO can then notify connected clients that relevant data has changed, allowing the interface to refresh or update without requiring every participant to reload the page.

The backend has been designed around:
- User-specific rooms.
- Plan-specific rooms.
- Membership checks before a user can join a plan room.
- Controller-level event emission through the Socket.IO server instance.

### Example event flow

```mermaid
sequenceDiagram
    autonumber
    actor MemberA
    actor MemberB
    participant ClientA as Member A browser
    participant API as Express API
    participant DB as PostgreSQL
    participant Socket as Socket.IO
    participant ClientB as Member B browser

    MemberA->>ClientA: Votes on a place
    ClientA->>API: Submit vote
    API->>DB: Validate and save vote
    DB-->>API: Vote saved
    API->>Socket: Emit plan update
    Socket-->>ClientB: Deliver update to authorised plan room
    ClientB->>API: Fetch latest plan data if needed
    API-->>ClientB: Updated plan information
```

The exact event names and payload structures should be taken from the current `socket.js`, controllers, and frontend listeners. Plan-specific rooms must remain protected by membership checks.

---

## Security and access control

Security-sensitive rules belong on the backend, not only in the user interface.

Planify's known security approach includes:

- Password hashing with bcrypt.
- JWT-based authentication.
- Cookie-based authentication using HTTP-only cookies.
- Protected Express routes using authentication middleware.
- Creator-only checks for finalisation operations.
- Plan-membership checks for plan-specific access.
- Server-side validation of invitation expiry and use limits.
- Server-side enforcement of suggestion and voting restrictions.
- Server-side handling of the Google Places API key.

### Security checklist

- [ ] Keep `.env` files out of version control.
- [ ] Never commit API keys, JWT secrets, database passwords, or private credentials.
- [ ] Keep third-party API keys on the backend.
- [ ] Use HTTPS in production.
- [ ] Configure CORS with the intended frontend origin.
- [ ] Use secure cookie settings appropriate to the deployment environment.
- [ ] Validate and authorise every plan-scoped operation on the server.
- [ ] Avoid returning password hashes or sensitive token data in API responses.
- [ ] Use parameterised SQL queries.
- [ ] Avoid logging secrets or authentication cookies.

---

## Project structure

The project is organised as frontend and backend workspaces. The following is a high-level guide; consult the repository for the exact current file tree.

```text
Planify/
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   └── PlanDetails.jsx
│   │   ├── components/
│   │   ├── services/
│   │   │   └── api.js
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── planConfig.js
│   │   ├── controllers/
│   │   ├── db/
│   │   │   ├── pool.js
│   │   │   └── schema.sql
│   │   ├── middlewares/
│   │   │   └── authMiddleware.js
│   │   ├── routes/
│   │   ├── socket.js
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── package.json
├── .gitignore
└── README.md
```

### Important backend areas

| Area | Responsibility |
|---|---|
| `routes/` | Defines HTTP endpoints and attaches middleware |
| `controllers/` | Implements request handling and business logic |
| `middlewares/` | Authentication and request-level protection |
| `db/` | PostgreSQL connection and schema |
| `config/` | Shared application configuration |
| `socket.js` | Socket.IO setup and access to the server instance |

### Important frontend areas

| Area | Responsibility |
|---|---|
| `pages/` | Route-level screens |
| `components/` | Reusable interface components |
| `services/` | API communication and request functions |
| `api.js` | Shared Axios client configuration |

---

## Getting started

These instructions describe the local development setup. Use the scripts defined in the checked-in `package.json` files; script names can differ between project versions.

### Prerequisites

Install the following:

- Node.js and npm.
- PostgreSQL 18, or Docker with Docker Compose / Docker Engine.
- Git.
- A Google Places API key if you want to use live Google place search.

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd Planify
```

### 2. Install dependencies

If the root package is configured for npm workspaces:

```bash
npm install
```

Otherwise, install dependencies in the frontend and backend directories separately:

```bash
cd backend
npm install

cd ../frontend
npm install
```

Use the approach supported by the repository's root `package.json`.

### 3. Configure PostgreSQL

Create a PostgreSQL database for the application. The local development setup previously used:

- Database: `planify_db`
- PostgreSQL container: `planify-postgres`
- Host port: `5433`
- Container port: `5432`

If you use Docker, configure the container and persistent volume according to your local environment. Do not assume an existing container or volume is safe to delete.

Apply the schema from the backend database directory using the method supported by the project:

```bash
psql -U <db-user> -d planify_db -f backend/src/db/schema.sql
```

If the schema is managed through migrations in the current repository, use those migrations instead of manually applying the SQL file.

### 4. Configure environment variables

Create the backend environment file using the variable names read by the backend source code. A template is shown below; adjust it to match `backend/src/db/pool.js`, the server entry point, and the relevant integrations.

```env
PORT=3000
NODE_ENV=development

# Database — use the configuration style supported by db/pool.js
PGHOST=localhost
PGPORT=5433
PGDATABASE=planify_db
PGUSER=your_postgres_user
PGPASSWORD=your_postgres_password

# Authentication
JWT_SECRET=replace_with_a_long_random_secret

# External place search (optional for local mock mode)
GOOGLE_PLACES_API_KEY=

# Frontend origin used by CORS
CLIENT_URL=http://localhost:5173
```

If the backend uses `DATABASE_URL` rather than individual `PG*` variables, configure the connection string expected by `db/pool.js` instead. Do not define both styles unless the implementation explicitly supports both.

Create a frontend environment file only for public, browser-safe configuration. Never put database credentials, JWT secrets, or private Google API keys in `VITE_*` variables.

### 5. Start the backend and frontend

Open separate terminals and run the development scripts defined in each package:

```bash
# Terminal 1
cd backend
npm run dev
```

```bash
# Terminal 2
cd frontend
npm run dev
```

If the project uses different script names, check:

```bash
npm run
```

The previously used local development ports were:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`

The backend health endpoint is available at `/health` in the discussed setup. Confirm the actual route and response in the current server code.

---

## Environment configuration

| Variable | Used for | Required |
|---|---|---|
| `PORT` | Backend listening port | Usually optional if a default exists |
| `NODE_ENV` | Environment-specific behaviour | Recommended |
| `PGHOST` | PostgreSQL host | Depends on DB configuration |
| `PGPORT` | PostgreSQL port | Depends on DB configuration |
| `PGDATABASE` | Database name | Depends on DB configuration |
| `PGUSER` | Database user | Depends on DB configuration |
| `PGPASSWORD` | Database password | Depends on DB configuration |
| `DATABASE_URL` | Alternative PostgreSQL connection string | Only if supported by `db/pool.js` |
| `JWT_SECRET` | JWT signing and verification | Yes |
| `GOOGLE_PLACES_API_KEY` | Server-side Google Places search | Optional for development mock mode |
| `CLIENT_URL` | Allowed frontend origin for CORS | Depends on server configuration |

**Do not commit real environment files.** Commit a safe `.env.example` with placeholder values if the repository needs to document configuration.

---

## Development notes

### Project decisions

The following are deliberate product decisions:

- The application uses React + Vite and a conventional Express backend.
- The project is not intended to be migrated to Next.js or NestJS.
- The creator is responsible for finalising place selections.
- Each member can add up to five place suggestions per plan.
- Invitation links have a 24-hour expiry and a five-use limit.
- The creator's initial availability setup is limited to two time options.
- Place search is displayed in groups of ten results.
- Poll notifications are intentionally excluded.
- A standalone Budget feature is intentionally excluded. Do not add budget APIs, controllers, routes, or UI without a product decision to change this.

### Testing checklist

Before merging a change that affects planning or collaboration, test the relevant flows:

- [ ] Register and log in.
- [ ] Create a plan and verify its details.
- [ ] Generate an invitation link.
- [ ] Join a plan using an invitation link.
- [ ] Verify duplicate membership is prevented.
- [ ] Verify invitation expiry and use limits.
- [ ] Verify creator and member permissions.
- [ ] Create and respond to availability options.
- [ ] Suggest a time if the current availability implementation supports it.
- [ ] Search for places and verify the ten-result page size.
- [ ] Navigate forward and backward through mock search pages.
- [ ] Test Google Places pagination when an API key is configured.
- [ ] Verify a new query resets pagination.
- [ ] Verify the five-suggestions-per-member limit.
- [ ] Verify place voting and creator-only finalisation.
- [ ] Verify suggestions and votes are blocked after finalisation.
- [ ] Verify notifications and real-time updates for authorised members.
- [ ] Verify unauthorised users cannot access plan-specific data.

---

## Future improvements

Potential areas for continued development include:

- More comprehensive automated tests for plan membership and collaboration rules.
- Stronger end-to-end coverage of invitation, availability, and place-selection flows.
- Improved loading, empty, and error states throughout the application.
- Better observability for API failures and real-time connection issues.
- Deployment documentation and production environment configuration.
- Accessibility and responsive-layout refinements.
- Clearer activity history for important plan decisions.

These are possible directions, not promises about features already available.

---

## Contributing

Contributions and thoughtful suggestions are welcome.

For changes to the application:

1. Check the existing implementation before changing an established workflow.
2. Keep frontend API calls consistent with backend routes and response structures.
3. Enforce permissions and validation on the backend.
4. Keep database schema changes aligned with the application queries.
5. Do not commit secrets or local environment files.
6. Test the affected workflow before submitting a change.
7. Update this README when architecture, setup steps, or product behaviour changes.

For substantial changes, open an issue first to describe the problem and proposed approach.

---

## License

No license has been specified in this README. Add a `LICENSE` file and update this section before presenting the repository as open source. Until a license is added, normal copyright restrictions apply.

---

## Author

**Planify** is an independent full-stack development project.

If you are viewing this repository, feel free to explore the code, review the architecture, and share constructive feedback.
