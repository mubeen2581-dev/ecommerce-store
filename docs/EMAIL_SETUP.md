# Email Service Setup Guide

Currently, emails are **only logged to the console** for development. This guide shows you how to enable **real email sending** using Resend (or keep console mode).

## 📧 Current Status

**Default Mode:** Console logging only (development)
- ✅ Works out of the box
- ✅ Tokens are displayed in API terminal
- ❌ No actual emails are sent

---

## 🚀 Option 1: Keep Console Mode (Current - Recommended for Development)

**Nothing to do!** Console mode is the default and works great for development.

**How it works:**
1. Register a user or request password reset
2. Check the API terminal for the token/URL
3. Copy and paste the URL to verify/reset

**When to use:** Development, testing, local builds

---

## ✉️ Option 2: Enable Real Email Sending with Resend

### Step 1: Get Resend API Key

1. Go to [resend.com](https://resend.com)
2. Sign up for a free account (100 emails/day free tier)
3. Go to **API Keys** section
4. Create a new API key
5. Copy the API key (starts with `re_...`)

### Step 2: Install Dependencies

```bash
pnpm install
```

The `resend` package is already added to `package.json`, so this will install it.

### Step 3: Configure Environment Variables

Edit `apps/api/.env` (you already have `EMAIL_FROM` set!):

Add these lines to your existing email configuration:

```env
# Email Configuration (EMAIL_FROM is already set)
EMAIL_FROM=noreply@example.com
# Add these two lines:
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_api_key_here
```

**Important:** For Resend, you need to:
- Update `EMAIL_FROM` to use a verified domain, OR
- Use their test domain: `onboarding@resend.dev` (only for testing)

**Note:** `EMAIL_FROM=noreply@example.com` is already in your `.env` file, but you'll need to change it to a verified domain when using Resend, or use `onboarding@resend.dev` for testing.

### Step 4: Restart API Server

```bash
# Stop the current server (Ctrl+C)
# Then restart
pnpm dev
```

### Step 5: Test It!

1. Register a new user
2. Check your email inbox (not the console!)
3. You should receive the verification email

---

## 🔧 Configuration Options

### Environment Variables

Add to `apps/api/.env`:

```env
# Email Provider: 'console' or 'resend'
EMAIL_PROVIDER=console

# Resend API Key (required if EMAIL_PROVIDER=resend)
RESEND_API_KEY=

# Sender email address
EMAIL_FROM=noreply@example.com
```

### Modes

| Mode | Value | Description |
|------|-------|-------------|
| Console | `console` | Logs emails to terminal (default) |
| Resend | `resend` | Sends real emails via Resend |

---

## 📝 Resend Setup Details

### Using Your Own Domain (Production)

1. **Verify your domain** in Resend dashboard
2. **Add DNS records** (SPF, DKIM, DMARC)
3. **Update EMAIL_FROM** in `.env` to use your domain:
   ```env
   EMAIL_FROM=noreply@yourdomain.com
   ```

### Using Resend Test Domain (Development Only)

For quick testing, you can use:
```env
EMAIL_FROM=onboarding@resend.dev
```

**Note:** This only works for testing and has limitations.

---

## 🧪 Testing Email Setup

### Test Console Mode:
```bash
# Make sure .env has:
EMAIL_PROVIDER=console

# Register a user
# Check API terminal for token
```

### Test Resend Mode:
```bash
# Make sure .env has:
EMAIL_PROVIDER=resend
RESEND_API_KEY=re_your_key_here
EMAIL_FROM=onboarding@resend.dev  # or your verified domain

# Register a user
# Check your actual email inbox
```

---

## 🔍 Troubleshooting

### Issue: "Resend package not installed"
**Solution:**
```bash
cd apps/api
pnpm install resend
```

### Issue: "Failed to send email via Resend"
**Check:**
1. Is `RESEND_API_KEY` correct in `.env`?
2. Is `EMAIL_FROM` a verified domain or using `onboarding@resend.dev`?
3. Check Resend dashboard for error logs
4. Check API console for detailed error messages

### Issue: "Emails still going to console"
**Check:**
1. Is `EMAIL_PROVIDER=resend` in `.env`?
2. Is `RESEND_API_KEY` set?
3. Did you restart the API server after changing `.env`?

### Issue: "Module 'resend' not found"
**Solution:**
```bash
pnpm install
```

---

## 💰 Resend Pricing

- **Free Tier:** 100 emails/day, 3,000 emails/month
- **Pro:** $20/month for 50,000 emails
- **Enterprise:** Custom pricing

**Perfect for:** Development and small production apps

---

## 🔄 Alternative Email Services

If you prefer a different service, you can modify `apps/api/src/lib/email.ts`:

### SendGrid
```bash
pnpm add @sendgrid/mail
```

### AWS SES
```bash
pnpm add @aws-sdk/client-ses
```

### Mailgun
```bash
pnpm add mailgun.js
```

---

## ✅ Recommended Setup

**For Development:**
- Use `EMAIL_PROVIDER=console` (default)
- Check terminal for tokens

**For Production:**
- Use `EMAIL_PROVIDER=resend`
- Verify your domain
- Set up proper `EMAIL_FROM`

---

## 📚 Additional Resources

- [Resend Documentation](https://resend.com/docs)
- [Resend API Reference](https://resend.com/docs/api-reference)
- [Email Best Practices](https://resend.com/docs/best-practices)

---

**Happy emailing! 📧**

