import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function seedRBAC() {
  console.log('Seeding RBAC...');

  // Create roles
  const roles = [
    { key: 'owner', description: 'Full access to all features' },
    { key: 'admin', description: 'Administrative access' },
    { key: 'manager', description: 'Management access' },
    { key: 'support', description: 'Customer support access' },
    { key: 'fulfillment', description: 'Order fulfillment access' },
  ];

  for (const roleData of roles) {
    await prisma.role.upsert({
      where: { key: roleData.key },
      update: {},
      create: roleData,
    });
  }

  // Create permissions
  const permissions = [
    'products:read',
    'products:write',
    'products:delete',
    'orders:read',
    'orders:write',
    'orders:delete',
    'customers:read',
    'customers:write',
    'customers:delete',
    'promotions:read',
    'promotions:write',
    'promotions:delete',
    'settings:read',
    'settings:write',
    'audit_logs:read',
    'users:read',
    'users:write',
    'users:delete',
  ];

  for (const permissionKey of permissions) {
    await prisma.permission.upsert({
      where: { key: permissionKey },
      update: {},
      create: { key: permissionKey },
    });
  }

  // Assign permissions to roles
  const rolePermissions: Record<string, string[]> = {
    owner: permissions,
    admin: [
      'products:read',
      'products:write',
      'products:delete',
      'orders:read',
      'orders:write',
      'orders:delete',
      'customers:read',
      'customers:write',
      'customers:delete',
      'promotions:read',
      'promotions:write',
      'promotions:delete',
      'settings:read',
      'settings:write',
      'audit_logs:read',
      'users:read',
      'users:write',
    ],
    manager: [
      'products:read',
      'products:write',
      'orders:read',
      'orders:write',
      'customers:read',
      'customers:write',
      'promotions:read',
      'promotions:write',
    ],
    support: [
      'orders:read',
      'orders:write',
      'customers:read',
      'customers:write',
    ],
    fulfillment: [
      'orders:read',
      'orders:write',
    ],
  };

  for (const [roleKey, permKeys] of Object.entries(rolePermissions)) {
    const role = await prisma.role.findUnique({ where: { key: roleKey } });
    if (!role) continue;

    for (const permKey of permKeys) {
      const permission = await prisma.permission.findUnique({ where: { key: permKey } });
      if (!permission) continue;

      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }

  console.log('RBAC seeding completed');
}

