# 🏔️ Apex Node

**The Gold Standard for Production-Ready Node.js Backends.**

Apex Node is a premium, highly scalable, and security-hardened Node.js + TypeScript framework template. It is engineered for developers who value **time-to-market**, **architectural integrity**, and **enterprise-grade security**.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue.svg)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748.svg)](https://www.prisma.io/)
[![BullMQ](https://img.shields.io/badge/BullMQ-Queues-orange.svg)](https://docs.bullmq.io/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## 💎 The Value Proposition

Why use **Apex Node**?

1.  **🚀 Zero to Production in Seconds**: Skip the repetitive setup of Auth, DB loaders, Logging, and Security. Start writing business logic on minute one.
2.  **🛡️ Security-First Mindset**: Built-in protections against OWASP Top 10 including CSRF, XSS, NoSQL Injection, and Brute Force.
3.  **🏗️ Scalability by Design**: A modular, layered architecture (Controllers -> Services -> Repositories) that grows with your team and your traffic.
4.  **⚡ High Performance**: Integrated Redis caching and BullMQ background processing to keep your main thread fast.
5.  **🧩 Flexibility**: Dual-database support (Prisma for SQL, Mongoose for NoSQL) allowing you to choose the right tool for the job.

---

## ✨ Features at a Glance

### 🔐 Identity & Access
- **Advanced Auth**: JWT Access/Refresh token rotation + secure cookie storage.
- **Enterprise RBAC**: Full Role-Based Access Control with auto-seeding of roles/permissions.
- **Social Integration**: Ready-to-use Google & Facebook OAuth strategies.
- **User Lifecycle**: Email verification, Password reset, and Profile management.

### 🛡️ Hardened Security
- **Rate Limiting**: Redis-backed protection for API endpoints.
- **Sanitization**: Auto-sanitization of inputs to prevent XSS and Injection.
- **Security Headers**: Optimal Helmet.js configuration for production.
- **CSRF/HPP**: Hardened against Cross-Site Request Forgery and Parameter Pollution.

### Apex Node - Architecture Guide & DX
- **Modular Pattern**: Features are isolated into self-contained modules.
- **Clean Code**: Strict ESLint/Prettier rules and Type-safe Zod validation.
- **Observability**: Structured Winston logging with daily rotation and Morgan HTTP tracing.
- **DevOps**: Fully Dockerized with optimized `Dockerfile` and `docker-compose` profiles.

---

## 📂 Project Blueprint

```text
.
├── prisma/                     # Database schema (SQL)
├── tests/                      # Global integration tests
├── docs/                       # Architecture & API Specs
├── scripts/                    # Automation & Migration scripts
├── src/                        # ⚡ Core Source
│   ├── modules/                # Feature Modules (Auth, User, etc.)
│   │   └── [feature]/          # Layered: Controller -> Service -> Repo
│   ├── database/               # DB Adapters (Prisma & Mongoose)
│   ├── loaders/                # App Startup & Dependency Orchestration
│   ├── middlewares/            # Auth, RBAC, Validation, Security
│   ├── config/                 # Centralized Env Validation (Zod)
│   ├── emails/                 # BullMQ-backed Mailing System
│   ├── queues/                 # Background Job Management
│   ├── jobs/                   # Cron & Scheduled Tasks
│   └── common/                 # Global Response/Exception Handlers
└── docker-compose.yml          # Production Orchestration
```

---

## 🚀 Getting Started

### 1. Installation
```bash
git clone https://github.com/your-username/apex-node.git
cd apex-node
npm install
```

### 2. Environment Setup
```bash
cp .env.example .env
# Fill in your Database and Redis credentials
```

### 3. Launch Development
```bash
# Start required services (Redis, Mongo)
npm run dev:services

# Run the app in development mode
npm run dev
```

### 4. Docker (One Command)
```bash
docker-compose up -d
```

---

## 📊 API Specification
Detailed API documentation is available in the [docs/api-spec.yaml](./docs/api-spec.yaml) (Open with Swagger).

---

## 📝 Documentation
Explore the deep-dive guides:
- [Architectural Overview](./docs/architecture.md)
- [RBAC System Guide](./docs/architecture.md#rbac-system)
- [Database Adapter Pattern](./docs/architecture.md#3-database-adapter-pattern)

---

## 📄 License
This project is licensed under the MIT License.

---
Made with precision for the modern web.
