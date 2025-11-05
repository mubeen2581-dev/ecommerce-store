import { PrismaClient } from '@prisma/client';
import argon2 from 'argon2';
import { seedRBAC } from './rbac';

async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
  });
}

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Seed RBAC first
  await seedRBAC();

  // Create default warehouse (required for inventory)
  const defaultWarehouse = await prisma.warehouse.upsert({
    where: { code: 'DEFAULT' },
    update: {},
    create: {
      name: 'Default Warehouse',
      code: 'DEFAULT',
    },
  });

  // Create admin users with different roles
  const adminHash = await hashPassword('admin123');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      hash: adminHash,
      name: 'Admin User',
      role: 'admin',
      emailVerified: true,
    },
  });

  // Create owner user
  const ownerHash = await hashPassword('owner123');
  const owner = await prisma.user.upsert({
    where: { email: 'owner@example.com' },
    update: {},
    create: {
      email: 'owner@example.com',
      hash: ownerHash,
      name: 'Owner User',
      role: 'owner',
      emailVerified: true,
    },
  });

  // Create manager user
  const managerHash = await hashPassword('manager123');
  const manager = await prisma.user.upsert({
    where: { email: 'manager@example.com' },
    update: {},
    create: {
      email: 'manager@example.com',
      hash: managerHash,
      name: 'Manager User',
      role: 'manager',
      emailVerified: true,
    },
  });

  // Create test customer
  const customerHash = await hashPassword('customer123');
  const customer = await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      hash: customerHash,
      name: 'Test Customer',
      role: 'customer',
      emailVerified: true,
    },
  });

  // Create sample brand
  const brand = await prisma.brand.upsert({
    where: { slug: 'sample-brand' },
    update: {},
    create: {
      name: 'Sample Brand',
      slug: 'sample-brand',
    },
  });

  // Create categories with images
  const electronicsCategory = await prisma.category.upsert({
    where: { slug: 'electronics' },
    update: {
      imageUrl: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800&h=600&fit=crop',
    },
    create: {
      name: 'Electronics',
      slug: 'electronics',
      imageUrl: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=800&h=600&fit=crop',
    },
  });

  const clothingCategory = await prisma.category.upsert({
    where: { slug: 'clothing' },
    update: {
      imageUrl: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800&h=600&fit=crop',
    },
    create: {
      name: 'Clothing',
      slug: 'clothing',
      imageUrl: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800&h=600&fit=crop',
    },
  });

  const homeCategory = await prisma.category.upsert({
    where: { slug: 'home-garden' },
    update: {
      imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=600&fit=crop',
    },
    create: {
      name: 'Home & Garden',
      slug: 'home-garden',
      imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&h=600&fit=crop',
    },
  });

  // Create more brands
  const techBrand = await prisma.brand.upsert({
    where: { slug: 'tech-pro' },
    update: {},
    create: {
      name: 'TechPro',
      slug: 'tech-pro',
    },
  });

  const fashionBrand = await prisma.brand.upsert({
    where: { slug: 'fashion-house' },
    update: {},
    create: {
      name: 'Fashion House',
      slug: 'fashion-house',
    },
  });

  // Dummy products data with real image URLs (using Unsplash)
  const productsData = [
    {
      title: 'Wireless Bluetooth Headphones',
      slug: 'wireless-bluetooth-headphones',
      description: 'Premium wireless headphones with active noise cancellation, 30-hour battery life, and comfortable over-ear design. Perfect for music lovers and professionals who demand quality sound.',
      brandId: techBrand.id,
      categoryIds: [electronicsCategory.id],
      status: 'published' as const,
      priceMinor: 19999, // $199.99
      sku: 'WH-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&h=600&fit=crop', alt: 'Wireless Bluetooth Headphones', sort: 0 },
        { url: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=800&h=600&fit=crop', alt: 'Headphones side view', sort: 1 },
      ],
    },
    {
      title: 'Smart Watch Pro',
      slug: 'smart-watch-pro',
      description: 'Advanced smartwatch with fitness tracking, heart rate monitor, GPS, and 7-day battery life. Water-resistant design perfect for workouts and daily wear.',
      brandId: techBrand.id,
      categoryIds: [electronicsCategory.id],
      status: 'published' as const,
      priceMinor: 29999, // $299.99
      sku: 'SW-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&h=600&fit=crop', alt: 'Smart Watch Pro', sort: 0 },
      ],
    },
    {
      title: 'Laptop Stand Aluminum',
      slug: 'laptop-stand-aluminum',
      description: 'Ergonomic aluminum laptop stand that raises your laptop to eye level, improving posture and comfort. Adjustable height with ventilation slots for better cooling.',
      brandId: techBrand.id,
      categoryIds: [electronicsCategory.id],
      status: 'published' as const,
      priceMinor: 4999, // $49.99
      sku: 'LS-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800&h=600&fit=crop', alt: 'Laptop Stand', sort: 0 },
      ],
    },
    {
      title: 'Classic Cotton T-Shirt',
      slug: 'classic-cotton-tshirt',
      description: 'Comfortable 100% organic cotton t-shirt with classic fit. Perfect for everyday wear, available in multiple colors. Soft, breathable fabric that lasts wash after wash.',
      brandId: fashionBrand.id,
      categoryIds: [clothingCategory.id],
      status: 'published' as const,
      priceMinor: 2499, // $24.99
      sku: 'TS-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&h=600&fit=crop', alt: 'Classic Cotton T-Shirt', sort: 0 },
      ],
    },
    {
      title: 'Denim Jacket',
      slug: 'denim-jacket',
      description: 'Stylish denim jacket with classic design and comfortable fit. Made from premium denim fabric that gets better with age. Perfect for casual occasions.',
      brandId: fashionBrand.id,
      categoryIds: [clothingCategory.id],
      status: 'published' as const,
      priceMinor: 7999, // $79.99
      sku: 'DJ-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=600&fit=crop', alt: 'Denim Jacket', sort: 0 },
      ],
    },
    {
      title: 'Ceramic Coffee Mug Set',
      slug: 'ceramic-coffee-mug-set',
      description: 'Beautiful set of 4 ceramic coffee mugs with elegant design. Microwave and dishwasher safe. Perfect for your morning coffee or tea ritual.',
      brandId: brand.id,
      categoryIds: [homeCategory.id],
      status: 'published' as const,
      priceMinor: 3499, // $34.99
      sku: 'CM-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=800&h=600&fit=crop', alt: 'Ceramic Coffee Mug Set', sort: 0 },
      ],
    },
    {
      title: 'Indoor Plant Pot Set',
      slug: 'indoor-plant-pot-set',
      description: 'Modern set of 3 decorative plant pots perfect for indoor plants. Made from durable ceramic with drainage holes. Enhance your home or office decor.',
      brandId: brand.id,
      categoryIds: [homeCategory.id],
      status: 'published' as const,
      priceMinor: 4599, // $45.99
      sku: 'PP-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&h=600&fit=crop', alt: 'Indoor Plant Pot Set', sort: 0 },
      ],
    },
    {
      title: 'Wireless Charging Pad',
      slug: 'wireless-charging-pad',
      description: 'Fast wireless charging pad compatible with all Qi-enabled devices. Sleek design with LED indicator. Charging speed up to 15W for compatible devices.',
      brandId: techBrand.id,
      categoryIds: [electronicsCategory.id],
      status: 'published' as const,
      priceMinor: 2999, // $29.99
      sku: 'WC-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1580910051074-3af694686cf6?w=800&h=600&fit=crop', alt: 'Wireless Charging Pad', sort: 0 },
      ],
    },
    {
      title: 'Leather Wallet',
      slug: 'leather-wallet',
      description: 'Premium genuine leather wallet with RFID blocking technology. Multiple card slots and cash compartments. Handcrafted with attention to detail for durability and style.',
      brandId: fashionBrand.id,
      categoryIds: [clothingCategory.id],
      status: 'published' as const,
      priceMinor: 5999, // $59.99
      sku: 'LW-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&h=600&fit=crop', alt: 'Leather Wallet', sort: 0 },
      ],
    },
    {
      title: 'Desk Lamp LED',
      slug: 'desk-lamp-led',
      description: 'Modern LED desk lamp with adjustable brightness and color temperature. USB charging port, touch control, and flexible gooseneck design. Perfect for work or study.',
      brandId: techBrand.id,
      categoryIds: [electronicsCategory.id],
      status: 'published' as const,
      priceMinor: 3999, // $39.99
      sku: 'DL-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&h=600&fit=crop', alt: 'Desk Lamp LED', sort: 0 },
      ],
    },
    {
      title: 'Throw Blanket',
      slug: 'throw-blanket',
      description: 'Luxurious soft throw blanket made from premium materials. Perfect for snuggling on the couch, adding warmth to your bedroom, or as a decorative accent piece.',
      brandId: brand.id,
      categoryIds: [homeCategory.id],
      status: 'published' as const,
      priceMinor: 5499, // $54.99
      sku: 'TB-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1584100936595-1b21ee6eb6f6?w=800&h=600&fit=crop', alt: 'Throw Blanket', sort: 0 },
      ],
    },
    {
      title: 'Running Shoes',
      slug: 'running-shoes',
      description: 'High-performance running shoes with cushioned sole and breathable mesh upper. Designed for comfort and support during long runs. Lightweight and durable construction.',
      brandId: fashionBrand.id,
      categoryIds: [clothingCategory.id],
      status: 'published' as const,
      priceMinor: 12999, // $129.99
      sku: 'RS-001',
      images: [
        { url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&h=600&fit=crop', alt: 'Running Shoes', sort: 0 },
      ],
    },
  ];

  // Create all products
  const createdProducts = [];
  for (const productData of productsData) {
    const { categoryIds, images, brandId, priceMinor, sku, ...rest } = productData;
    const product = await prisma.product.upsert({
      where: { slug: productData.slug },
      update: {},
      create: {
        ...rest,
        brand: brandId ? { connect: { id: brandId } } : undefined,
        variants: {
          create: {
            sku: sku,
            priceMinor: priceMinor,
            currency: 'USD',
            inventory: {
              create: {
                warehouseId: defaultWarehouse.id,
                onHand: Math.floor(Math.random() * 50) + 20, // Random stock between 20-70
                reserved: 0,
                safetyStock: 5,
              },
            },
          },
        },
        images: {
          create: images.map((img, index) => ({
            url: img.url,
            alt: img.alt,
            sort: img.sort ?? index,
          })),
        },
        categories: {
          create: categoryIds.map((catId) => ({
            category: {
              connect: { id: catId },
            },
          })),
        },
      },
    });
    createdProducts.push(product);
  }

  // Verify data was actually inserted
  const userCount = await prisma.user.count();
  const productCount = await prisma.product.count();
  const categoryCount = await prisma.category.count();
  const brandCount = await prisma.brand.count();
  
  console.log('Seed completed:');
  console.log(`\n👤 Admin Users:`);
  console.log(`  - Owner: ${owner.email} / owner123 (Full access)`);
  console.log(`  - Admin: ${admin.email} / admin123 (Administrative access)`);
  console.log(`  - Manager: ${manager.email} / manager123 (Management access)`);
  console.log(`  - Customer: ${customer.email} / customer123`);
  console.log(`\n📦 Data:`);
  console.log(`  - Categories: ${categoryCount} (Electronics, Clothing, Home & Garden)`);
  console.log(`  - Brands: ${brandCount} (Sample Brand, TechPro, Fashion House)`);
  console.log(`  - Products: ${productCount} dummy products created`);
  console.log(`\n✅ Verification: ${userCount} users, ${productCount} products, ${categoryCount} categories, ${brandCount} brands in database`);
}

main()
  .catch((e) => {
    console.error('❌ Seed failed with error:');
    console.error(e);
    if (e.stack) console.error(e.stack);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

