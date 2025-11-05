# E-Commerce Platform

A production-grade e-commerce platform built with Next.js, Express, and PostgreSQL.

## Architecture

- **Frontend**: Next.js (App Router) with TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Express.js API with TypeScript, Prisma, PostgreSQL
- **Worker**: BullMQ for background jobs
- **Monorepo**: Turborepo with PNPM workspaces

## Quick Start

See [SETUP.md](./SETUP.md) for detailed setup instructions.

```bash
# Install dependencies
pnpm install

# Start databases
pnpm db:up

# Run migrations
pnpm prisma:mig

# Seed database (optional)
pnpm seed

# Start development servers
pnpm dev
```

## Project Structure

```
├── apps/
│   ├── web/          # Next.js storefront (port 3000)
│   ├── admin/        # Next.js admin dashboard (port 3001)
│   ├── api/          # Express API server (port 4000)
│   └── worker/       # BullMQ worker processes
├── packages/
│   ├── ui/           # Shared UI components
│   ├── types/        # Shared TypeScript types and Zod schemas
│   ├── sdk/          # Typed API client
│   └── config/       # Shared configs (ESLint, TypeScript, Tailwind)
```

## Features Implemented

✅ **M0 - Bootstrap**
- Turborepo monorepo structure
- Shared packages (config, types, ui, sdk)
- Express API with Prisma schema
- Next.js web storefront and admin apps
- Docker setup for PostgreSQL and Redis
- Basic CI pipeline
- Authentication foundation

✅ **M1 - Auth Foundation**
- JWT-based authentication
- Argon2id password hashing
- Refresh token rotation
- Basic login/register endpoints
- Protected routes middleware

🚧 **In Progress**
- Product management UI
- Cart functionality
- Checkout flow

## Scripts

- `pnpm dev` - Start all apps in development mode
- `pnpm build` - Build all apps
- `pnpm lint` - Lint all packages
- `pnpm typecheck` - Type check all packages
- `pnpm db:up` - Start PostgreSQL and Redis containers
- `pnpm db:down` - Stop containers
- `pnpm prisma:mig` - Run database migrations
- `pnpm prisma:studio` - Open Prisma Studio
- `pnpm seed` - Seed database with test data

## Environment Variables

See [SETUP.md](./SETUP.md) for required environment variables.

## Documentation

- [Setup Guide](./SETUP.md)
- [Master Plan](./docs/MASTER_PLAN.md)

## Development

The project uses:
- **Turborepo** for monorepo management
- **PNPM** for package management
- **TypeScript** for type safety
- **Prisma** for database ORM
- **Tailwind CSS** for styling
- **TanStack Query** for data fetching
- **Zod** for validation

## License

Private project
