# Dwello

Dwello is a full-stack rental-property marketplace for landlords and tenants. It lets guests browse published properties, tenants save listings and send enquiries, and landlords create, manage, publish, archive, and receive enquiries for their properties.

The repository contains a React client and an Express REST API, backed by PostgreSQL through Prisma.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [User Roles](#user-roles)
- [Data Model](#data-model)
- [API Overview](#api-overview)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Development Commands](#development-commands)
- [Production Build](#production-build)
- [Security and Validation](#security-and-validation)
- [Troubleshooting](#troubleshooting)

## Features

### Public

- Browse published rental properties.
- Filter and search property listings.
- View property details, galleries, amenities, rent, deposit, and location.
- Paginate and sort property results.
- Register or log in through role-aware flows.

### Tenant

- Create a tenant account.
- Maintain a personal profile and location.
- Save properties to a favorites list.
- Submit enquiries to landlords.
- Review submitted enquiries and their statuses.
- Change account password.

### Landlord

- Create rental listings with property details and availability.
- Upload, reorder, remove, and designate primary property images.
- Save listings as drafts.
- Publish, archive, or restore listings.
- Edit and delete owned listings.
- View enquiries received for owned properties.
- Accept, reject, or close enquiries.

## Technology Stack

### Client

| Technology | Purpose |
| --- | --- |
| React 19 | Component-based user interface |
| TypeScript | Static typing |
| Vite 8 | Development server and production bundler |
| React Router 7 | Route-based navigation and role guards |
| Tailwind CSS 4 | Utility-first styling |
| Axios | API requests and access-token refresh handling |
| Motion | Interface transitions and animation |
| Lucide React | Icons |

### Server

| Technology | Purpose |
| --- | --- |
| Node.js and Express 5 | REST API |
| TypeScript | Static typing |
| Prisma 7 | PostgreSQL ORM and migrations |
| PostgreSQL | Persistent data store |
| JSON Web Tokens | Access-token authentication |
| bcryptjs | Password hashing |
| Zod | Request validation |
| Multer | Multipart image uploads |
| Cloudinary | Cloud property-image storage |
| Helmet and CORS | HTTP security and frontend-origin control |
| express-rate-limit | Authentication endpoint throttling |

## Architecture

```text
Browser
  |
  | HTTP/JSON + cookies
  v
React/Vite client (:5173)
  |
  | /api requests
  v
Express REST API (:5000)
  |
  +--> Prisma --> PostgreSQL
  |
  +--> Cloudinary --> property images
```

The client keeps the short-lived access token in memory and uses an HTTP-only refresh-token cookie for session restoration and silent token refresh. Axios attaches the access token to API requests and refreshes it after a `401` response when a refresh is appropriate.

The server separates concerns into routes, controllers, middleware, validators, services, utilities, and configuration. Client-facing routes are mounted below `/api`.

## User Roles

| Role | Access |
| --- | --- |
| Guest | Public property browsing and authentication pages |
| Tenant | Property browsing, favorites, profile, enquiries, and account settings |
| Landlord | Listing creation and management, image management, and received enquiries |

Frontend routes use authentication and role checks. The API also enforces authentication and role requirements on protected endpoints; the UI is not the only authorization boundary.

## Data Model

Prisma models property the core marketplace entities:

- **User**: account identity, role, profile, password hash, and optional avatar.
- **Session**: refresh-token session metadata with expiry and revocation state.
- **Property**: listing details, rent, deposit, dimensions, address, location, availability, and status.
- **PropertyImage**: Cloudinary URL/public ID, primary-image flag, and display order.
- **Favorite**: a unique tenant-to-property saved-property relationship.
- **Enquiry**: tenant message, status, and tenant/property relationships.

Property statuses are `DRAFT`, `PUBLISHED`, and `ARCHIVED`. Enquiry statuses are `PENDING`, `ACCEPTED`, `REJECTED`, and `CLOSED`. Users have the `TENANT` or `LANDLORD` role.

The Prisma schema is at [`server/prisma/schema.prisma`](server/prisma/schema.prisma), and existing migration history is stored in [`server/prisma/migrations/`](server/prisma/migrations/).

## API Overview

The API is available at `http://localhost:5000/api` by default.

| Prefix | Responsibility |
| --- | --- |
| `/api/health` | API liveness |
| `/api/health/db` | PostgreSQL connectivity |
| `/api/auth` | Registration, login, refresh, logout, current user, password change |
| `/api/properties` | Public listings, landlord listing CRUD, status changes, and image management |
| `/api/favorites` | Tenant saved-property operations |
| `/api/enquiries` | Tenant enquiries and landlord enquiry management |
| `/api/users` | Authenticated profile updates |

The exact request and response contracts are implemented in [`server/src/routes/`](server/src/routes/) and [`server/src/controllers/`](server/src/controllers/).

Useful health endpoints:

- `GET /api/health`
- `GET /api/health/db`

## Project Structure

```text
dwello/
├── client/
│   ├── src/
│   │   ├── components/       # Reusable layout, property, and UI components
│   │   ├── hooks/            # React contexts and application state
│   │   ├── pages/
│   │   │   ├── auth/         # Login and registration
│   │   │   ├── public/       # Property browsing and details
│   │   │   ├── tenant/       # Tenant dashboard and account pages
│   │   │   └── landlord/     # Listing and enquiry management
│   │   ├── services/         # Axios client and API service modules
│   │   ├── App.tsx           # Route and provider composition
│   │   └── main.tsx          # React entry point
│   └── package.json
├── server/
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema
│   │   └── migrations/       # Migration history
│   └── src/
│       ├── config/           # Environment validation
│       ├── controllers/      # HTTP request handlers
│       ├── lib/              # Prisma and Cloudinary setup
│       ├── middleware/       # Authentication, uploads, validation, errors
│       ├── routes/           # Express route definitions
│       ├── services/         # External-service integration
│       ├── utils/            # Shared authentication utilities
│       ├── validators/       # Zod schemas
│       ├── app.ts            # Express application
│       └── server.ts         # API process entry point
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20 or newer
- npm
- PostgreSQL
- A Cloudinary account with cloud name, API key, and API secret

### 1. Install dependencies

From the repository root:

```powershell
cd client
npm install

cd ..\server
npm install
```

### 2. Configure the server

In `server/`, create `.env` from the example:

```powershell
Copy-Item .env.example .env
```

Fill in the required PostgreSQL, JWT, frontend, and Cloudinary values described below.

### 3. Set up the database

From `server/`:

```powershell
npx prisma generate
npx prisma migrate dev
```

To inspect the database interactively:

```powershell
npx prisma studio
```

### 4. Configure the client

The client uses `http://localhost:5000/api` by default. To use another API URL, create `client/.env`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

### 5. Run both applications

Start the API:

```powershell
cd server
npm run dev
```

Start the client in a separate terminal:

```powershell
cd client
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`.

## Environment Variables

### Server: `server/.env`

| Variable | Required | Example / notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_ACCESS_SECRET` | Yes | Long, random secret for access tokens |
| `JWT_ACCESS_EXPIRES_IN` | No | Default: `15m` |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | No | Default: `7` |
| `PORT` | No | Default: `5000` |
| `CLIENT_URL` | Yes in production | Frontend origin, for example `http://localhost:5173` |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret |

Example server configuration:

```dotenv
DATABASE_URL=postgresql://postgres:password@localhost:5432/dwello
JWT_ACCESS_SECRET=replace-with-a-long-random-secret
JWT_ACCESS_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN_DAYS=7
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Do not commit real secrets or `.env` files.

### Client: `client/.env`

| Variable | Required | Example |
| --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5000/api` |

## Development Commands

### Client

Run from `client/`:

```powershell
npm run dev       # Start Vite development server
npm run build     # Type-check and produce dist/
npm run lint      # Run ESLint
npm run preview   # Preview the production build
```

### Server

Run from `server/`:

```powershell
npm run dev       # Start with tsx watch
npm run build     # Compile TypeScript to dist/
npm start         # Run the compiled server
npx prisma generate
npx prisma migrate dev
npx prisma migrate deploy
npx prisma studio
```

## Production Build

Build the client and server independently:

```powershell
cd client
npm run build

cd ..\server
npm run build
npm start
```

For deployment:

- Set `NODE_ENV=production`.
- Set `CLIENT_URL` to the deployed frontend origin.
- Set a persistent PostgreSQL `DATABASE_URL`.
- Run Prisma migrations before starting the server.
- Set strong JWT and Cloudinary credentials.
- Deploy `client/dist/` to a static host or integrate it with the same hosting provider.
- Enable HTTPS and set cookie and CORS settings appropriate for your final domains.

## Security and Validation

- Passwords are hashed with bcryptjs.
- Access tokens are short-lived bearer tokens.
- Refresh tokens are represented as hashed session records and can be expired or revoked.
- Protected API routes verify authentication and required roles.
- CORS is restricted to `CLIENT_URL`.
- Helmet adds common HTTP security headers.
- Authentication routes use rate limiting.
- Express JSON and URL-encoded request limits are set to `100kb`.
- Prisma provides parameterized database access.
- UUID route parameters and uploaded property images are validated.
- Zod validators are used for application input.

## Troubleshooting

### Server fails to start

Confirm `server/.env` contains `DATABASE_URL`, `JWT_ACCESS_SECRET`, and valid Cloudinary variables. Verify that PostgreSQL is running and that the connection string points to an existing database.

### Database errors

Run `npx prisma generate` after schema changes and `npx prisma migrate dev` to apply development migrations. Use `/api/health/db` to test database connectivity.

### CORS or credential errors

Make sure `CLIENT_URL` in `server/.env` exactly matches the client origin, including protocol and port. The client must use `withCredentials: true`, which is configured in the shared Axios instance.

### Image upload failures

Verify all three Cloudinary variables and ensure the selected image passes the server's upload and image-validation middleware.
