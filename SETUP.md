# Setup Guide

## Prerequisites

- Node.js 18+ installed
- PNPM 8+ installed (`npm install -g pnpm`)
- Docker and Docker Compose installed

## Initial Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Start PostgreSQL and Redis:**
   ```bash
   pnpm db:up
   ```

3. **Set up environment variables:**
   
   **Quick setup (recommended):**
   ```bash
   pnpm setup:env
   ```
   
   This will automatically create all required `.env` files in the correct locations.
   
   **OR manually create the files:**
   
   If you prefer to create them manually, each app has its own `.env` file location:
   
   **Create `apps/api/.env`** (for Express API):
   ```env
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ecommerce
   REDIS_URL=redis://localhost:6379
   JWT_SECRET=your-secret-key-change-in-production-min-32-chars
   JWT_ACCESS_TTL=900
   JWT_REFRESH_TTL=2592000
   WEB_URL=http://localhost:3000
   ADMIN_URL=http://localhost:3001
   NODE_ENV=development
   PORT=4000
   ```

   **Create `apps/web/.env.local`** (for Next.js storefront):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
   ```

   **Create `apps/admin/.env.local`** (for Next.js admin):
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
   ```

   **Optional:** If you want to override Docker Compose variables, you can create a root `.env` file (this is optional and only for Docker):
   ```env
   # .env (in root directory - optional, for docker-compose only)
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=postgres
   POSTGRES_DB=ecommerce
   ```

4. **Generate Prisma client:**
   ```bash
   pnpm prisma:generate
   ```

5. **Run database migrations:**
   ```bash
   pnpm prisma:mig
   ```
   (When prompted for migration name, use: `init`)

6. **Seed the database:**
   ```bash
   pnpm seed
   ```
   
   This creates:
   - Admin user: `admin@example.com` / `admin123`
   - Customer user: `customer@example.com` / `customer123`
   - Sample product

7. **Start development servers:**
   ```bash
   pnpm dev
   ```

   This will start:
   - Web storefront: http://localhost:3000
   - Admin dashboard: http://localhost:3001
   - API server: http://localhost:4000
   - Worker: Running in background

## Testing the Setup

1. **Test API health:**
   ```bash
   curl http://localhost:4000/health
   ```

2. **Test login:**
   - Visit http://localhost:3000/login
   - Login with `customer@example.com` / `customer123`

3. **View products:**
   - Visit http://localhost:3000/products

4. **Admin access:**
   - Visit http://localhost:3001
   - Login with `admin@example.com` / `admin123`

## Troubleshooting

### Database connection errors
- Ensure Docker containers are running: `docker ps`
- Check PostgreSQL is up: `docker logs ecommerce-postgres`
- Verify DATABASE_URL in `apps/api/.env`

### Port already in use
- Change ports in respective `.env` files or `package.json` scripts
- Kill processes using those ports

### Prisma errors
- Run `pnpm prisma:generate` again
- Check `DATABASE_URL` is correct
- Ensure migrations ran: `pnpm prisma:mig`

### Module not found errors
- Run `pnpm install` again
- Clear node_modules and reinstall: `rm -rf node_modules && pnpm install`

## Next Steps

- Implement product management in admin
- Add image upload functionality
- Complete checkout flow
- Add payment processing
- See `docs/MASTER_PLAN.md` for full roadmap

