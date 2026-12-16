# TaskFlow Lite

TaskFlow Lite is a collaborative task management REST API built with Java 21 and Spring Boot.

## Technology

- Java 21
- Spring Boot 4.0.10
- Springdoc OpenAPI 3.0.3
- Maven
- Spring Web
- Spring Data JPA
- PostgreSQL JDBC
- JUnit 5
- Spring Security
- BCrypt
- JJWT

## Frontend

The React frontend lives in `frontend/`. It provides:

- Separate sign-in and registration flows, including password confirmation
- A dashboard with project totals, task counts by status, and recently updated tasks
- A My Work view for tasks assigned to the signed-in user across accessible projects
- A projects page for creating and opening projects
- Project task boards grouped by status, with combined status/priority/assignee filters, drag-and-drop status changes, assignment, due dates, and task details
- Per-project completion percentages and overdue task indicators
- A task detail panel with comments and edit/delete actions
- A project members page with owner-managed user search, add, and remove actions
- Profile and settings for updating account details, changing the password, and signing out
- Loading, empty, and API error states

The frontend uses React, Vite, and basic CSS. Vite proxies `/api` requests to the local Spring Boot backend at `http://localhost:8080`, so no separate CORS setup is needed for local development.
Dashboard totals and project completion are calculated from accessible tasks returned by the API. New due dates cannot be set in the past. An existing overdue due date can be retained while editing or completing that task; changing the due date still requires today or a future date.

### Run the frontend locally

Use Node.js 20 or newer. Install frontend dependencies once:

```powershell
cd frontend
npm install
```

In one terminal, start the backend from the repository root:

```powershell
.\mvnw.cmd spring-boot:run
```

In another terminal:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`. Keep both servers running. The frontend stores the access token in the current browser session and sends it as a Bearer token.

Only authenticated users can search registered accounts to add them to a project. Search matches names or email addresses, but results include only the user's ID and name. Results are limited to ten matches and exclude the current user.

## API Reference

| Method | URL | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Application health |
| POST | `/api/auth/register` | No | Register a user |
| POST | `/api/auth/login` | No | Obtain a JWT access token |
| GET | `/api/users/me` | Bearer token | Get the authenticated profile |
| GET | `/api/users/search?query=...` | Bearer token | Search by name or email; returns up to ten user IDs and names |
| PUT | `/api/users/me` | Bearer token | Update profile name and email |
| PATCH | `/api/users/me/password` | Bearer token | Change password |
| POST | `/api/projects` | Bearer token | Create project |
| GET | `/api/projects?page=0&size=20` | Bearer token | List accessible projects |
| GET | `/api/projects/{projectId}` | Bearer token | Get project |
| PUT | `/api/projects/{projectId}` | Bearer token | Update owned project |
| DELETE | `/api/projects/{projectId}` | Bearer token | Delete owned project |
| GET | `/api/tasks?assignedToMe=true&page=0&size=20` | Bearer token | List accessible tasks, optionally limited to tasks assigned to the current user |
| POST | `/api/projects/{projectId}/members` | Bearer token | Owner adds a member |
| GET | `/api/projects/{projectId}/members` | Bearer token | List members |
| DELETE | `/api/projects/{projectId}/members/{userId}` | Bearer token | Owner removes a member |
| POST | `/api/projects/{projectId}/tasks` | Bearer token | Create task |
| GET | `/api/projects/{projectId}/tasks?page=0&size=20` | Bearer token | List project tasks |
| GET | `/api/tasks/{taskId}` | Bearer token | Get task |
| PUT | `/api/tasks/{taskId}` | Bearer token | Update task |
| DELETE | `/api/tasks/{taskId}` | Bearer token | Delete by owner or creator |
| POST | `/api/tasks/{taskId}/comments` | Bearer token | Add comment |
| GET | `/api/tasks/{taskId}/comments?page=0&size=20` | Bearer token | List comments |
| DELETE | `/api/comments/{commentId}` | Bearer token | Delete by author or project owner |

Swagger UI is available at `/swagger-ui.html` after the application starts.

## Database Design

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER ||--o{ PROJECT_MEMBER : joins
    PROJECT ||--o{ PROJECT_MEMBER : contains
    PROJECT ||--o{ TASK : contains
    USER o|--o{ TASK : is_assigned
    USER ||--o{ TASK : creates
    TASK ||--o{ COMMENT : contains
    USER ||--o{ COMMENT : writes

    USER {
        bigint id PK
        varchar email UK
        varchar name
        varchar password_hash
        timestamp created_at
        timestamp updated_at
    }

    PROJECT {
        bigint id PK
        varchar name
        varchar description
        bigint owner_id FK
        timestamp created_at
        timestamp updated_at
    }

    PROJECT_MEMBER {
        bigint id PK
        bigint project_id FK
        bigint user_id FK
        timestamp created_at
        timestamp joined_at
    }

    TASK {
        bigint id PK
        varchar title
        varchar description
        bigint project_id FK
        bigint assigned_user_id FK
        bigint creator_id FK
        varchar status
        varchar priority
        date due_date
        timestamp created_at
        timestamp updated_at
    }

    COMMENT {
        bigint id PK
        bigint task_id FK
        bigint author_id FK
        varchar content
        timestamp created_at
        timestamp updated_at
    }
```

## Neon Setup

1. Create a Neon project and database.
2. Copy the PostgreSQL connection details.
3. Copy `.env.example` to `.env`.
4. Set `DB_URL` as a JDBC URL beginning with `jdbc:postgresql://`.
5. Set `DB_USERNAME` and `DB_PASSWORD`.
6. Set `JWT_SECRET` to a random string of at least 32 characters.

Spring Boot loads `.env` from the project root when the application starts. Keep the values unquoted and do not commit `.env`; it is excluded by `.gitignore`.

```text
Copy-Item .env.example .env
```

Never commit real Neon credentials or JWT secrets.

## Local Setup

```powershell
java -version
Copy-Item .env.example .env
# Edit .env and replace the placeholders before running.
.\mvnw.cmd spring-boot:run
```

The health endpoint is `http://localhost:8080/api/health`.

## Testing

The existing suite contains eleven `@SpringBootTest` tests that exercise the application services and repositories:

- User registration and BCrypt
- Duplicate email and login behavior
- JWT parsing
- Project CRUD and ownership
- Project membership and access
- Task CRUD and assignment
- Comment creation and moderation
- Profile update and password change

The tests use the PostgreSQL database configured by `DB_URL` (Neon if that URL points to Neon); they do not start or provision a database. Test data uses unique email addresses, and database changes roll back after each integration test.

Four database-free contract tests verify the JWT user-ID claim and lookup, search response serialization without email, and project-delete persistence errors returning HTTP 409. Running the complete Maven suite still requires a reachable, schema-compatible PostgreSQL database because of the existing Spring application-context test class.

Run all tests:

```powershell
.\mvnw.cmd test
```

Run the frontend utility tests:

```powershell
cd frontend
npm test
```

## Limitations

- Access tokens use a fixed lifetime and have no refresh tokens.
- ProjectMember currently has redundant membership timestamps retained for compatibility.
- Contract coverage checks stable-ID JWT authentication, the user-search response shape, and project-delete HTTP 409 handling. Pagination response contents, authentication/authorization denials, and request validation across endpoints still lack HTTP-level tests.
- No Flyway migration system is currently configured.
- Hibernate `validate` mode does not create tables or indexes.
- No production deployment is configured.

## Future Improvements

- Add Flyway migrations before schema expansion.
- Add explicit indexes for project, task, comment, and membership foreign keys.
- Add refresh tokens or shorter access-token lifetimes if requirements change.
- Add profile and password HTTP integration tests.

## Architecture

The application is a modular monolith with the following request flow:

`Client -> Controller -> Service -> Repository -> PostgreSQL`

The backend reads database and authentication configuration from environment variables or the root `.env` file:

- `DB_URL`: Neon JDBC URL
- `DB_USERNAME`: PostgreSQL username
- `DB_PASSWORD`: PostgreSQL password
- `JWT_SECRET`: secret used to sign JWT access tokens; set a random value of at least 32 characters

The application validates the existing database schema on startup and does not create tables. Never commit credentials.
