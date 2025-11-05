# Resend Free Tier Limitations

## ⚠️ Important: Email Sending Restrictions

If you're using Resend's **free tier**, there are important limitations that affect who can receive emails.

## 🔒 Free Tier Restrictions

### **Restriction 1: Testing Emails Only**
Resend's free tier allows you to **only send emails to your own email address** (the one you used to sign up for Resend).

**Your Resend Account Email:** `mubeenmustafa65@gmail.com`

### What This Means:

✅ **WILL RECEIVE EMAILS:**
- `mubeenmustafa65@gmail.com` ✅
- Any email to your Resend account email ✅

❌ **WILL NOT RECEIVE EMAILS:**
- `zahiddev37@gmail.com` ❌
- `any-other-email@gmail.com` ❌
- Any email NOT matching your Resend account email ❌

### Error Message:
When you try to send to other emails, Resend returns:
```
403 - validation_error
"You can only send testing emails to your own email address (mubeenmustafa65@gmail.com). 
To send emails to other recipients, please verify a domain at resend.com/domains"
```

---

## ✅ Solutions

### **Option 1: Verify a Domain (Recommended for Production)**

This allows you to send emails to **any recipient**.

1. **Go to Resend Dashboard:** https://resend.com/domains
2. **Add Your Domain:**
   - Click "Add Domain"
   - Enter your domain (e.g., `yourdomain.com`)
3. **Add DNS Records:**
   - SPF record
   - DKIM records
   - DMARC record (optional)
   - Resend will provide exact values
4. **Wait for Verification:**
   - Usually takes 5-15 minutes
   - Resend will verify your DNS records
5. **Update Your `.env`:**
   ```env
   EMAIL_FROM=noreply@yourdomain.com
   # Keep using resend
   EMAIL_PROVIDER=resend
   RESEND_API_KEY=your_key_here
   ```
6. **Restart API Server:**
   ```bash
   # Stop and restart
   pnpm dev
   ```

**After domain verification:**
- ✅ Can send to ANY email address
- ✅ Professional email addresses
- ✅ Production ready

---

### **Option 2: Use Console Mode for Development**

If you don't need real emails during development:

1. **Change `.env`:**
   ```env
   EMAIL_PROVIDER=console
   # Remove or comment out RESEND_API_KEY
   # RESEND_API_KEY=...
   ```

2. **Check API Console:**
   - All tokens will be logged to console
   - Copy verification URLs from terminal
   - No emails actually sent

**Benefits:**
- ✅ No restrictions
- ✅ Works for all users
- ✅ Fast for development

**Drawbacks:**
- ❌ No real emails
- ❌ Must check console for tokens

---

### **Option 3: Manually Verify Emails (Quick Fix)**

For testing/development, you can manually verify emails in pgAdmin:

```sql
UPDATE users 
SET "emailVerified" = true 
WHERE email = 'zahiddev37@gmail.com';
```

This allows users to log in without email verification.

---

### **Option 4: Upgrade Resend Plan**

Resend's paid plans ($20/month) allow:
- ✅ Sending to any email address
- ✅ Higher email limits
- ✅ More features

**But:** Domain verification is still recommended for best deliverability.

---

## 📊 Current Situation

Based on your setup:

| Email Address | Can Receive Emails? | Reason |
|--------------|---------------------|--------|
| `mubeenmustafa65@gmail.com` | ✅ YES | Matches Resend account email |
| `zahiddev37@gmail.com` | ❌ NO | Different email - Resend blocks it |
| `admin@example.com` | ❌ NO | Different email - Resend blocks it |
| `customer@example.com` | ❌ NO | Different email - Resend blocks it |

---

## 🔍 How to Check if Email Was Sent

### Check API Logs:
Look for these messages in your API console:

**Success:**
```
✅ Email sent via Resend
```

**Failed (Restricted):**
```
⚠️  Resend restriction: You can only send testing emails to your own email address
⚠️  Email to zahiddev37@gmail.com was rejected
```

### Check Resend Dashboard:
1. Go to https://resend.com/emails
2. Look for the email entry
3. Check status:
   - ✅ **Delivered** = Success
   - ❌ **Failed** = Check error details
   - ⚠️ **Rejected** = Usually domain/restriction issue

---

## 🚀 Recommended Setup

### For Development:
```env
EMAIL_PROVIDER=console
```
- All emails logged to console
- No restrictions
- Easy testing

### For Production:
```env
EMAIL_PROVIDER=resend
EMAIL_FROM=noreply@yourdomain.com  # Use verified domain
RESEND_API_KEY=your_key_here
```
- Verify your domain first
- Can send to anyone
- Professional setup

---

## 📝 Summary

**Why `mubeenmustafa65@gmail.com` receives emails:**
- ✅ Matches your Resend account email
- ✅ Free tier allows emails to your own address

**Why `zahiddev37@gmail.com` doesn't receive emails:**
- ❌ Different from Resend account email
- ❌ Free tier blocks emails to other addresses
- ❌ Resend returns 403 error (validation_error)

**Solution:**
1. Verify a domain in Resend (for production)
2. OR use console mode (for development)
3. OR manually verify in database (quick fix)

---

## 🔗 Resources

- [Resend Domain Verification](https://resend.com/domains)
- [Resend API Documentation](https://resend.com/docs)
- [Resend Pricing](https://resend.com/pricing)

---

**Need Help?**
Check your API logs for detailed error messages when emails fail to send.

