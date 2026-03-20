# Node.js Production Template - Architecture

## Overview

This template follows a **modular architecture** designed for scalability, maintainability, and easy onboarding. The architecture is inspired by Domain-Driven Design (DDD) and Clean Architecture principles.

## Directory Structure

```
src/
├── config/              # Configuration management
│   ├── index.ts         # Main config with env validation (Zod)
│   ├── database.config.ts
│   ├── jwt.config.ts
│   ├── mail.config.ts
│   ├── redis.config.ts
│   └── cors.config.ts
│
├── loaders/             # Application initialization
│   ├── index.ts         # Loader orchestrator
│   ├── mongoose.loader.ts
│   ├── prisma.loader.ts
│   ├── redis.loader.ts
│   └── rbac.loader.ts   # Auto-seeds roles/permissions
│
├── database/            # Database adapters (independent)
│   ├── mongoose/        # MongoDB adapter (primary)
│   │   ├── connection.ts
│   │   └── models/
│   └── prisma/          # SQL adapter (optional, removable)
│       ├── client.ts
│       └── index.ts
│
├── modules/             # Feature modules
│   ├── auth/            # Authentication module
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── validators/  # Zod schemas
│   │   ├── dtos/
│   │   ├── routes/
│   │   ├── strategies/  # Passport strategies
│   │   └── tests/
│   └── user/            # User management module
│       └── ...
│
├── middlewares/         # Express middleware
│   ├── auth.middleware.ts      # JWT authentication
│   ├── rbac.middleware.ts      # Role-based authorization
│   ├── validate.middleware.ts  # Request validation
│   ├── rate-limit.middleware.ts
│   ├── security.middleware.ts
│   ├── csrf.middleware.ts
│   └── error.middleware.ts
│
├── emails/              # Email system
│   ├── templates/       # HTML & Text templates
│   ├── email.service.ts
│   ├── email.queue.ts   # BullMQ queue
│   └── email.processor.ts
│
├── jobs/                # Background jobs
│   ├── email.job.ts
│   └── cleanup.job.ts
│
├── queues/              # Queue management
│   └── index.ts
│
├── logger/              # Logging system
│   ├── winston.ts
│   ├── daily-rotate.ts
│   └── http-logger.ts
│
├── common/              # Shared utilities
│   ├── responses/       # API response helpers
│   ├── exceptions/      # Custom exceptions
│   └── types/           # TypeScript types
│
├── constants/           # Application constants
│   └── index.ts
│
├── utils/               # Utility functions
│   └── index.ts
│
├── app.ts               # Express app factory
└── server.ts            # Entry point
```

## Design Principles

### 1. Modular Architecture

Each feature is encapsulated in its own module with a consistent structure:
- **Controllers**: Handle HTTP requests/responses
- **Services**: Business logic
- **Repositories**: Database operations
- **Validators**: Input validation (Zod)
- **DTOs**: Data transfer objects

### 2. Dependency Injection Pattern

Services and repositories are designed to be easily injectable, enabling:
- Unit testing with mocks
- Swapping implementations
- Loose coupling

### 3. Database Adapter Pattern

Two independent database adapters are provided:
- **Mongoose (MongoDB)**: Primary adapter
- **Prisma (SQL)**: Optional adapter

To switch adapters, simply update the repository implementations.

### 4. Security Layers

Multiple layers of security:
1. **Rate Limiting**: express-rate-limit with Redis
2. **XSS Protection**: Helmet + custom sanitization
3. **NoSQL Injection**: express-mongo-sanitize
4. **CSRF**: Token-based protection
5. **CORS**: Configurable whitelist
6. **Authentication**: JWT with refresh tokens
7. **Authorization**: Role & Permission-based (RBAC)

### 5. Error Handling

Centralized error handling with:
- Custom exception classes
- Consistent error responses
- Automatic logging
- Development stack traces

## Request Flow

```
Request
    ↓
Security Middleware (Helmet, XSS, etc.)
    ↓
Rate Limiting
    ↓
CORS
    ↓
Body Parsing
    ↓
Authentication (JWT)
    ↓
Authorization (RBAC)
    ↓
Validation (Zod)
    ↓
Controller
    ↓
Service (Business Logic)
    ↓
Repository (Database)
    ↓
Response
```

## Adding a New Module

1. Create the module directory: `src/modules/[module-name]/`
2. Add subdirectories: controllers, services, repositories, validators, dtos, routes
3. Implement each layer following existing patterns
4. Register routes in `src/app.ts`
5. Add tests in the module's tests directory

## Environment Variables

All environment variables are validated at startup using Zod. See `.env.example` for the complete list.

## Testing Strategy

- **Unit Tests**: Test services and utilities in isolation
- **Integration Tests**: Test API endpoints with test database
- **E2E Tests**: Test complete user flows

Run tests:
```bash
npm test              # Run all tests
npm run test:watch    # Watch mode
npm run test:coverage # Coverage report
```
