# pgAdmin Setup Guide

pgAdmin is a web-based administration tool for PostgreSQL. This guide shows you how to access and use pgAdmin to view and manage your database.

## 🚀 Quick Start

### 1. Start Docker Services (includes pgAdmin)

```bash
pnpm db:up
```

This will start:
- PostgreSQL (port 5432)
- Redis (port 6379)
- **pgAdmin** (port 5050)

### 2. Access pgAdmin

1. Open your browser and go to:
   ```
   http://localhost:5050
   ```

2. **Login credentials:**
   - **Email:** `admin@example.com`
   - **Password:** `admin`

### 3. Connect to PostgreSQL Database

Once logged into pgAdmin, follow these steps:

#### Step 1: Add New Server
1. Right-click on **"Servers"** in the left sidebar
2. Select **"Register"** → **"Server..."**

#### Step 2: General Tab
- **Name:** `E-Commerce DB` (or any name you prefer)
- Click **"Connection"** tab

#### Step 3: Connection Tab
Fill in the following:
- **Host name/address:** `postgres` (or `localhost` if connecting from outside Docker)
- **Port:** `5432`
- **Maintenance database:** `ecommerce`
- **Username:** `postgres`
- **Password:** `postgres`
- ✅ Check **"Save password"** (optional, for convenience)

#### Step 4: Save Connection
Click **"Save"** button

---

## 📊 Using pgAdmin

### View Tables

1. Expand **"Servers"** → **"E-Commerce DB"** → **"Databases"** → **"ecommerce"** → **"Schemas"** → **"public"** → **"Tables"**
2. You'll see all your tables:
   - `users`
   - `products`
   - `categories`
   - `addresses`
   - `verification_tokens`
   - etc.

### View Table Data

1. Right-click on any table (e.g., `users`)
2. Select **"View/Edit Data"** → **"All Rows"**
3. You'll see all the data in that table

### Run SQL Queries

1. Right-click on **"ecommerce"** database
2. Select **"Query Tool"**
3. Type your SQL query:
   ```sql
   SELECT * FROM users;
   ```
4. Click **"Execute"** (or press F5)

### View Verification Tokens

To see email verification and password reset tokens:

```sql
SELECT 
  vt.id,
  vt.token,
  vt.type,
  vt.expires_at,
  u.email as user_email,
  vt.created_at
FROM verification_tokens vt
JOIN users u ON vt.user_id = u.id
ORDER BY vt.created_at DESC;
```

### View All Users

```sql
SELECT 
  id,
  email,
  name,
  role,
  email_verified,
  created_at
FROM users
ORDER BY created_at DESC;
```

### View Products

```sql
SELECT 
  p.id,
  p.title,
  p.slug,
  p.status,
  b.name as brand_name,
  COUNT(pv.id) as variant_count
FROM products p
LEFT JOIN brands b ON p.brand_id = b.id
LEFT JOIN product_variants pv ON p.id = pv.product_id
GROUP BY p.id, b.name
ORDER BY p.created_at DESC;
```

---

## 🔧 Alternative: Using Prisma Studio

If you prefer a simpler tool, you can also use **Prisma Studio**:

```bash
pnpm prisma:studio
```

Then open: `http://localhost:5555`

**Prisma Studio advantages:**
- ✅ No setup required
- ✅ Automatically shows all tables
- ✅ Easy to edit data
- ✅ Great for quick checks

**pgAdmin advantages:**
- ✅ Full SQL query editor
- ✅ Advanced database management
- ✅ Performance monitoring
- ✅ Professional DBA tool

---

## 🐛 Troubleshooting

### Issue: Can't connect to PostgreSQL

**If using `postgres` as hostname (recommended):**
- Make sure you're connecting from within Docker network
- Use `postgres` as hostname (not `localhost`)

**If using `localhost`:**
- Make sure PostgreSQL port 5432 is exposed
- Check Docker container is running: `docker ps`

### Issue: pgAdmin login page not loading

**Check:**
1. Is pgAdmin container running?
   ```bash
   docker ps | grep pgadmin
   ```

2. Check logs:
   ```bash
   docker logs ecommerce-pgadmin
   ```

3. Try restarting:
   ```bash
   pnpm db:down
   pnpm db:up
   ```

### Issue: "Password authentication failed"

**Verify credentials:**
- Username: `postgres`
- Password: `postgres`
- Database: `ecommerce`

These match your `docker-compose.yml` and `apps/api/.env` settings.

---

## 📝 Common Queries

### Find unverified users
```sql
SELECT email, name, created_at 
FROM users 
WHERE email_verified = false;
```

### Find expired verification tokens
```sql
SELECT * 
FROM verification_tokens 
WHERE expires_at < NOW();
```

### Count users by role
```sql
SELECT role, COUNT(*) as count 
FROM users 
GROUP BY role;
```

### View recent registrations
```sql
SELECT 
  email,
  name,
  role,
  email_verified,
  created_at
FROM users
ORDER BY created_at DESC
LIMIT 10;
```

---

## 🔐 Security Notes

**For Development:**
- Default credentials are fine
- pgAdmin is only accessible on `localhost:5050`

**For Production:**
1. Change `PGADMIN_DEFAULT_PASSWORD` in `docker-compose.yml`
2. Use a strong password
3. Consider restricting access to pgAdmin
4. Use environment variables for sensitive data

---

## 📚 Additional Resources

- [pgAdmin Documentation](https://www.pgadmin.org/docs/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Prisma Studio Guide](https://www.prisma.io/studio)

---

**Happy database exploring! 🗄️**

