# Roles and Access Control Guide

This document explains the different user roles and how to access admin routes with each role.

## Available Roles

### 1. **Owner** (`owner`)
- **Access**: Full access to all features and permissions
- **Permissions**: All permissions (read, write, delete for all resources)
- **Use Case**: Business owner, super admin

### 2. **Admin** (`admin`)
- **Access**: Administrative access to most features
- **Permissions**: 
  - Products: read, write, delete
  - Orders: read, write, delete
  - Customers: read, write, delete
  - Promotions: read, write, delete
  - Settings: read, write
  - Audit logs: read
  - Users: read, write
- **Use Case**: Store administrator

### 3. **Manager** (`manager`)
- **Access**: Management access to operational features
- **Permissions**:
  - Products: read, write (no delete)
  - Orders: read, write (no delete)
  - Customers: read, write (no delete)
  - Promotions: read, write (no delete)
- **Use Case**: Store manager, operational staff

### 4. **Support** (`support`)
- **Access**: Customer support access
- **Permissions**:
  - Orders: read, write
  - Customers: read, write
- **Use Case**: Customer service representatives

### 5. **Fulfillment** (`fulfillment`)
- **Access**: Order fulfillment access
- **Permissions**:
  - Orders: read, write
- **Use Case**: Warehouse staff, shipping team

### 6. **Customer** (`customer`)
- **Access**: Frontend store access only
- **Permissions**: None (frontend only)
- **Use Case**: Regular customers

## Accessing Admin Routes

### Roles with Admin Access

Only these roles can access the admin dashboard (`http://localhost:3001`):
- ✅ **Owner** (`owner`)
- ✅ **Admin** (`admin`)
- ✅ **Manager** (`manager`)

### How to Access Admin Routes

1. **Go to Admin Login**: `http://localhost:3001/login`

2. **Login with credentials**:
   - **Owner**: `owner@example.com` / `owner123`
   - **Admin**: `admin@example.com` / `admin123`
   - **Manager**: `manager@example.com` / `manager123`

3. **After login**, you'll be redirected to the admin dashboard at `http://localhost:3001`

4. **Access admin routes**:
   - `/` - Dashboard
   - `/products` - Products list
   - `/products/new` - Create product
   - `/products/[id]/edit` - Edit product
   - `/categories` - Categories management
   - `/orders` - Orders management (when implemented)

### Role-Based Route Protection

The system automatically checks:
- **Authentication**: User must be logged in
- **Role**: User must have `owner`, `admin`, or `manager` role
- **Permissions**: API endpoints check specific permissions

### Example: Protected Route Usage

```tsx
// In a page component
<ProtectedRoute requireAuth>
  {/* Only owner, admin, or manager can see this */}
  <AdminContent />
</ProtectedRoute>

// For specific role
<ProtectedRoute requireAuth requireRole="owner">
  {/* Only owner can see this */}
  <OwnerOnlyContent />
</ProtectedRoute>
```

### API Permission Checks

API routes check permissions using middleware:

```typescript
// Example: Products API
adminProductRoutes.post(
  '/',
  requirePermission(PERMISSIONS.PRODUCTS_WRITE), // Requires write permission
  async (req, res) => {
    // Only users with products:write permission can access
  }
);
```

## Permission Comparison

| Permission | Owner | Admin | Manager | Support | Fulfillment | Customer |
|------------|-------|-------|---------|---------|-------------|----------|
| `products:read` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| `products:write` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| `products:delete` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `orders:read` | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| `orders:write` | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| `orders:delete` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `customers:read` | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `customers:write` | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| `customers:delete` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `promotions:read` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| `promotions:write` | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| `promotions:delete` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `settings:read` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `settings:write` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `users:read` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `users:write` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| `users:delete` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `audit_logs:read` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

## Testing Different Roles

After running `pnpm seed`, you can test different roles:

1. **Test Owner Access**:
   ```
   Login: owner@example.com
   Password: owner123
   Access: Full admin access
   ```

2. **Test Admin Access**:
   ```
   Login: admin@example.com
   Password: admin123
   Access: Admin access (can't delete users)
   ```

3. **Test Manager Access**:
   ```
   Login: manager@example.com
   Password: manager123
   Access: Management access (can't delete products/orders)
   ```

4. **Test Customer Access**:
   ```
   Login: customer@example.com
   Password: customer123
   Access: Frontend only (cannot access admin routes)
   ```

## Creating New Users with Roles

To create a new user with a specific role, you can:

1. **Via Seed Script**: Add to `apps/api/src/seed/index.ts`
2. **Via API**: Use the admin user creation endpoint (when implemented)
3. **Via Database**: Directly in PostgreSQL (not recommended)

## Notes

- All seeded users have `emailVerified: true` for testing purposes
- In production, users should verify their email before getting full access
- Role checks happen on both frontend (`ProtectedRoute`) and backend (`requirePermission` middleware)
- Frontend checks are for UX; backend checks are for security
