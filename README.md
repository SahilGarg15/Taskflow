# TaskFlow Lite

TaskFlow Lite is a collaborative task management REST API built with Java 21 and Spring Boot.

## Technology

- Java 21
- Spring Boot 4.0.10
- Maven
- Spring Web
- Spring Data JPA
- PostgreSQL JDBC
- JUnit 5
- Spring Security
- BCrypt
- JJWT
- Springdoc OpenAPI

## Frontend

The React frontend lives in `frontend/`. It provides:

- Separate sign-in and registration flows, including password confirmation
- A dashboard with project totals, task counts by status, and recently updated tasks
- A projects page for creating and opening projects
- Project task boards grouped by status, with drag-and-drop status changes, assignment, due dates, and task details
- A task detail panel with comments and edit/delete actions
- A project members page with owner-managed user search, add, and remove actions
- Profile and settings for updating account details, changing the password, and signing out
- Loading, empty, and API error states

The frontend uses React, Vite, and basic CSS. Vite proxies `/api` requests to the local Spring Boot backend at `http://localhost:8080`, so no separate CORS setup is needed for local development.
Dashboard totals are calculated from the accessible project and task pages returned by the API. Due dates cannot be earlier than today, including when editing an existing task. To save an overdue task, clear its due date or choose today/a future date.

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

Only authenticated users can search registered accounts to add them to a project. Search results are limited to ten matches and do not include the current user.

## API Reference

| Method | URL | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Application health |
| POST | `/api/auth/register` | No | Register a user |
| POST | `/api/auth/login` | No | Obtain a JWT access token |
| GET | `/api/users/me` | Bearer token | Get the authenticated profile |
| GET | `/api/users/search?query=...` | Bearer token | Search up to ten users by name or email |
| PUT | `/api/users/me` | Bearer token | Update profile name and email |
| PATCH | `/api/users/me/password` | Bearer token | Change password |
| POST | `/api/projects` | Bearer token | Create project |
| GET | `/api/projects?page=0&size=20` | Bearer token | List accessible projects |
| GET | `/api/projects/{projectId}` | Bearer token | Get project |
| PUT | `/api/projects/{projectId}` | Bearer token | Update owned project |
| DELETE | `/api/projects/{projectId}` | Bearer token | Delete owned project |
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
.\mvnw.cmd test
.\mvnw.cmd spring-boot:run
```

The health endpoint is `http://localhost:8080/api/health`.

## Testing

The suite contains live Neon-backed integration tests that verify:

- User registration and BCrypt
- Duplicate email and login behavior
- JWT parsing
- Project CRUD and ownership
- Project membership and access
- Task CRUD and assignment
- Comment creation and moderation
- Profile update and password change

Test users, projects, tasks, and comments are cleaned up after each test.

Run all tests:

```powershell
.\mvnw.cmd test
```

## Limitations

- Access tokens use a fixed lifetime and have no refresh tokens.
- ProjectMember currently has redundant membership timestamps retained for compatibility.
- No pagination result test has been added for HTTP endpoints.
- No Flyway migration system is currently configured.
- Hibernate `validate` mode does not create tables or indexes.
- No production deployment is configured.

## Future Improvements

- Add Flyway migrations before schema expansion.
- Add explicit indexes for project, task, comment, and membership foreign keys.
- Add refresh tokens or shorter access-token lifetimes if requirements change.
- Add profile and password HTTP integration tests.

## Architecture

The application uses a modular monolithic architecture:

`Client -> Controller -> Service -> Repository -> PostgreSQL`

Phase 1 currently has a controller only. Service and repository layers will be introduced when their responsibilities are required.

## Run Locally

Verify Java:

```powershell
java -version
```

Run the application:

```powershell
.\mvnw.cmd spring-boot:run
```

The health endpoint is available at:

`http://localhost:8080/api/health`

Example response:

```json
{
  "status": "UP"
}
```

## Test

```powershell
.\mvnw.cmd test
```

## Configuration

The application reads database configuration from environment variables:

- `DB_URL`: Neon JDBC URL
- `DB_USERNAME`: PostgreSQL username
- `DB_PASSWORD`: PostgreSQL password
- `JWT_SECRET`: reserved for authentication in a later phase

These values must be supplied through environment variables or an excluded local environment file. Never commit credentials.

## Phase 1 Scope

This phase verifies the Java/Spring Boot foundation, dependency setup, application startup, and REST request handling. It deliberately excludes Neon PostgreSQL and authentication to keep the first phase small.
