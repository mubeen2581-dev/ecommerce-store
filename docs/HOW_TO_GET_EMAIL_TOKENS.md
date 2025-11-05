# How to Get Email Verification & Password Reset Tokens

In **development mode**, emails are not actually sent. Instead, the tokens are logged to the **API server console** (terminal where you run `pnpm dev`).

## 🔍 Where to Find Tokens

### Method 1: Check API Console (Easiest)

When you register a new user or request a password reset, look at the **API server terminal** for a prominent box like this:

```
╔════════════════════════════════════════════════════════════╗
║              🔐 VERIFICATION EMAIL TOKEN                  ║
╚════════════════════════════════════════════════════════════╝
📧 Email: user@example.com
🔑 Token: abc123def456...
🔗 Verification URL: http://localhost:3000/verify-email?token=abc123def456...
╚════════════════════════════════════════════════════════════╝
```

**Copy the token or the full URL** and use it to verify your email or reset your password.

---

## 📋 Step-by-Step Instructions

### For Email Verification:

1. **Register a new user** at `http://localhost:3000/register`
2. **Check the API terminal** (where `pnpm dev` is running)
3. **Look for the box** with `🔐 VERIFICATION EMAIL TOKEN`
4. **Copy the full URL** (e.g., `http://localhost:3000/verify-email?token=...`)
5. **Paste it in your browser** to verify the email

### For Password Reset:

1. **Go to** `http://localhost:3000/forgot-password`
2. **Enter your email** and submit
3. **Check the API terminal** for `🔒 PASSWORD RESET EMAIL TOKEN`
4. **Copy the reset URL** (e.g., `http://localhost:3000/reset-password?token=...`)
5. **Paste it in your browser** to reset your password

---

## 🔧 Alternative Method: Database Query

If you missed the console output, you can also get tokens from the database:

### Using Prisma Studio (Visual):

```bash
pnpm prisma:studio
```

1. Open `http://localhost:5555` (Prisma Studio)
2. Click on **`VerificationToken`** table
3. Find the token:
   - For email verification: `type = 'email_verification'`
   - For password reset: `type = 'password_reset'`
4. Copy the `token` value
5. Use it in the URL: `http://localhost:3000/verify-email?token=<TOKEN>`

### Using SQL Query:

```sql
SELECT token, type, expires_at, user_id
FROM verification_tokens
WHERE user_id = '<USER_ID>'
ORDER BY created_at DESC
LIMIT 1;
```

---

## ⚠️ Important Notes

1. **Tokens expire:**
   - Email verification: **24 hours**
   - Password reset: **1 hour**

2. **Only the latest token works:**
   - Requesting a new verification/reset invalidates old tokens
   - Always use the most recent token from the console

3. **Development vs Production:**
   - **Development:** Tokens are logged to console (current setup)
   - **Production:** Tokens would be sent via actual email service (SendGrid/Resend)

---

## 🚀 Quick Test

Try this:

1. Register at `http://localhost:3000/register`
2. Immediately check the API console
3. You should see a box with your verification token
4. Copy the URL and paste it in your browser
5. Your email should be verified! ✅

---

## 📧 Setting Up Real Email (For Production)

To send actual emails, you'll need to:

1. **Choose an email service:**
   - [Resend](https://resend.com) (Recommended)
   - [SendGrid](https://sendgrid.com)
   - [AWS SES](https://aws.amazon.com/ses/)
   - [Mailgun](https://www.mailgun.com)

2. **Add API key to `.env`:**
   ```env
   EMAIL_API_KEY=your_api_key_here
   EMAIL_SERVICE=resend  # or sendgrid, ses, etc.
   ```

3. **Update `apps/api/src/lib/email.ts`:**
   - Add email service integration
   - Remove development logging (or keep for debugging)

For now, the console logging works perfectly for development! 🎉

