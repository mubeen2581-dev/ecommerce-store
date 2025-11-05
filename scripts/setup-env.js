#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const envFiles = [
  {
    path: 'apps/api/.env',
    content: `# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ecommerce

# Redis
REDIS_URL=redis://localhost:6379

# JWT Configuration
JWT_SECRET=change-this-to-a-random-secret-key-at-least-32-characters-long-in-production
JWT_ACCESS_TTL=900
JWT_REFRESH_TTL=2592000

# Application URLs
WEB_URL=http://localhost:3000
ADMIN_URL=http://localhost:3001

# Server Configuration
NODE_ENV=development
PORT=4000
LOG_LEVEL=info

# S3 Configuration (optional - for image uploads)
S3_BUCKET=
S3_REGION=us-east-1
S3_ACCESS_KEY=
S3_SECRET_KEY=

# Stripe Configuration (optional - for payments)
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

# Email Configuration
EMAIL_FROM=noreply@example.com
# Email Provider: 'console' (logs to terminal) or 'resend' (sends real emails)
EMAIL_PROVIDER=console
# Resend API Key (required if EMAIL_PROVIDER=resend)
# Get one at https://resend.com
RESEND_API_KEY=
`,
  },
  {
    path: 'apps/web/.env.local',
    content: `# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
`,
  },
  {
    path: 'apps/admin/.env.local',
    content: `# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
`,
  },
];

const rootDir = path.resolve(__dirname, '..');

console.log('Creating .env files...\n');

envFiles.forEach(({ path: filePath, content }) => {
  const fullPath = path.join(rootDir, filePath);
  const dir = path.dirname(fullPath);

  // Create directory if it doesn't exist
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Check if file already exists
  if (fs.existsSync(fullPath)) {
    console.log(`⚠️  ${filePath} already exists. Skipping...`);
  } else {
    fs.writeFileSync(fullPath, content);
    console.log(`✅ Created ${filePath}`);
  }
});

console.log('\n✨ Environment files setup complete!');
console.log('\n⚠️  IMPORTANT: Update apps/api/.env and change JWT_SECRET to a secure random string!');

