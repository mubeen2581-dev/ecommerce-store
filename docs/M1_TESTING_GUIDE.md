# M1 Milestone Testing Guide

This guide provides step-by-step instructions to test all M1 (Auth & Accounts) features.

## Quick Reference

### Getting Verification/Reset Tokens

**Method 1: Check API Logs**
- When verification or reset emails are "sent", check the API terminal output
- Look for: `Token: <token>` or `[EMAIL]` log entries
- Copy the token value

**Method 2: Check Database**
```bash
pnpm prisma:studio
```
- Open `VerificationToken` table
- Find token with matching `type` and `userId`
- Copy the `token` value
- Note: Tokens expire after set time (24h for email verification, 1h for password reset)

**Method 3: Check Console Logs**
- In development mode, tokens are logged to console
- Look for `logger.info` or `console.log` output with token values

---

## Prerequisites

1. **Start the development servers:**
   ```bash
   pnpm dev
   ```
   This should start:
   - API server at `http://localhost:5000`
   - Web storefront at `http://localhost:3000`
   - Admin dashboard at `http://localhost:3001`

2. **Verify Docker services are running:**
   ```bash
   docker-compose ps
   ```
   You should see PostgreSQL and Redis running.

3. **Database should be seeded:**
   ```bash
   pnpm seed
   ```
   This creates:
   - Admin user: `admin@example.com` / `admin123`
   - Customer user: `customer@example.com` / `customer123`

---

## Test 1: User Registration

### Steps:
1. Navigate to `http://localhost:3000`
2. Click on **"Sign Up"** or navigate to `http://localhost:3000/register`
3. Fill in the registration form:
   - Name: `Test User`
   - Email: `test@example.com`
   - Password: `Test1234!`
   - Confirm Password: `Test1234!`
4. Click **"Register"**

### Expected Results:
- ✅ Success message appears
- ✅ You are redirected to login page
- ✅ Check browser console (or API logs) for verification email message
- ✅ Check API terminal for: `[EMAIL] Sending verification email to: test@example.com`

### Verification:
- Try logging in immediately - should fail (email not verified)
- Check that you cannot access `/account` without verification

---

## Test 2: Email Verification

### Step A: Get Verification Token

1. **Check API logs** - Look for the verification token in the console output
   - Format: `Token: <token>`
   - Copy this token

   OR

2. **Check the database:**
   ```bash
   pnpm prisma:studio
   ```
   - Open `VerificationToken` table
   - Find the token for your test user
   - Copy the `token` value

### Step B: Verify Email

1. Navigate to `http://localhost:3000/verify-email?token=<YOUR_TOKEN>`
   - Replace `<YOUR_TOKEN>` with the actual token from Step A

2. OR use the verify email page:
   - Go to `http://localhost:3000/verify-email`
   - Enter the token manually

### Expected Results:
- ✅ Success message: "Email verified successfully"
- ✅ You are redirected to login page
- ✅ The user can now log in

---

## Test 3: Login

### Steps:
1. Navigate to `http://localhost:3000/login`
2. Enter credentials:
   - Email: `test@example.com` (or `customer@example.com` for seeded user)
   - Password: `Test1234!` (or `customer123` for seeded user)
3. Click **"Sign In"**

### Expected Results:
- ✅ Success message appears
- ✅ You are redirected to homepage
- ✅ Navigation shows your name and "Account" link
- ✅ "Sign In" / "Sign Up" links disappear
- ✅ You can access `/account` page

---

## Test 4: Access Protected Routes

### Steps:
1. **While logged in:**
   - Navigate to `http://localhost:3000/account`
   - ✅ Should see account dashboard with user info

2. **Logout:**
   - Click "Logout" or navigate to `http://localhost:3000/logout`

3. **Try accessing protected route:**
   - Navigate to `http://localhost:3000/account`
   - ✅ Should be redirected to `/login`

### Expected Results:
- ✅ Authenticated users can access `/account`
- ✅ Unauthenticated users are redirected to login
- ✅ After logout, protected routes are inaccessible

---

## Test 5: Profile Update

### Steps:
1. Login with any user account
2. Navigate to `http://localhost:3000/account`
3. Find the **"Profile Information"** section
4. Update your profile:
   - Name: `Updated Name`
   - Phone: `+1234567890`
5. Click **"Save Changes"**

### Expected Results:
- ✅ Success alert appears
- ✅ Profile information is updated
- ✅ Changes are visible immediately on the page
- ✅ Check API logs to verify the update request was successful

---

## Test 6: Change Password (API Test)

**Note:** Password change UI is not yet implemented on the account page. You can test it via API:

### Steps (Using API):
1. Login to get your authentication cookies
2. Use curl or Postman to test:

```bash
curl -X POST http://localhost:5000/api/v1/auth/change-password \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "currentPassword": "customer123",
    "newPassword": "NewPass123!"
  }'
```

### Expected Results:
- ✅ Success response from API
- ✅ You can logout and login with the new password
- ✅ Old password no longer works

### Verification:
- Logout
- Try logging in with old password - should fail
- Login with new password - should succeed

---

## Test 7: Address Management

**Note:** The account page currently only displays addresses (read-only). Create, update, and delete operations must be tested via API.

### Step A: View Addresses (UI Test)

1. Navigate to `http://localhost:3000/account` (while logged in)
2. Find the **"Addresses"** section
3. View existing addresses (if any)

### Expected Results:
- ✅ Addresses are displayed (if you have any)
- ✅ Shows address type, street, city, state, zip, country
- ✅ Default address is marked

### Step B: Create Address (API Test)

Use curl or Postman:

```bash
curl -X POST http://localhost:5000/api/v1/addresses \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "type": "shipping",
    "line1": "123 Main St",
    "line2": "Apt 4B",
    "city": "New York",
    "region": "NY",
    "zip": "10001",
    "country": "USA",
    "isDefault": true
  }'
```

### Expected Results:
- ✅ Success response with created address
- ✅ Refresh account page to see new address in the list

### Step C: Update Address (API Test)

```bash
curl -X PATCH http://localhost:5000/api/v1/addresses/<ADDRESS_ID> \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "line1": "456 Broadway"
  }'
```

Replace `<ADDRESS_ID>` with the actual address ID from Step B response.

### Expected Results:
- ✅ Success response
- ✅ Address is updated
- ✅ Refresh account page to see changes

### Step D: Delete Address (API Test)

```bash
curl -X DELETE http://localhost:5000/api/v1/addresses/<ADDRESS_ID> \
  -b cookies.txt
```

### Expected Results:
- ✅ Success response
- ✅ Address is deleted
- ✅ Refresh account page - address disappears from list

---

## Test 8: Password Reset Flow

### Step A: Request Password Reset

1. **Logout** if you're logged in
2. Navigate to `http://localhost:3000/forgot-password`
3. Enter your email: `test@example.com`
4. Click **"Send Reset Link"**

### Expected Results:
- ✅ Success message appears (even if email doesn't exist - for security)
- ✅ Check API logs for: `[EMAIL] Sending password reset email to: test@example.com`
- ✅ Password reset token is generated

### Step B: Get Reset Token

1. **Check API logs** - Look for the reset token in console output
   - Format: `Token: <token>`

   OR

2. **Check database via Prisma Studio:**
   ```bash
   pnpm prisma:studio
   ```
   - Open `VerificationToken` table
   - Find token with `type: 'password_reset'` for your user
   - Copy the `token` value

### Step C: Reset Password

1. Navigate to `http://localhost:3000/reset-password?token=<YOUR_TOKEN>`
   - Replace `<YOUR_TOKEN>` with the actual token

2. OR use the reset password page:
   - Go to `http://localhost:3000/reset-password`
   - Enter token manually
   - New Password: `ResetPass123!`
   - Confirm Password: `ResetPass123!`
3. Click **"Reset Password"**

### Expected Results:
- ✅ Success message appears
- ✅ You are redirected to login page
- ✅ You can login with the new password
- ✅ Old password no longer works
- ✅ Reset token is invalidated (cannot be reused)

---

## Test 9: Admin Dashboard Access

### Step A: Admin Login

1. Navigate to `http://localhost:3001`
2. You should be redirected to `http://localhost:3001/login` if not logged in
3. Login with admin credentials:
   - Email: `admin@example.com`
   - Password: `admin123`

### Expected Results:
- ✅ Successfully logged in
- ✅ Redirected to admin dashboard at `http://localhost:3001`
- ✅ Dashboard shows admin-specific content
- ✅ Navigation shows admin menu items

### Step B: Non-Admin Access Attempt

1. **Logout** from admin
2. Login with customer credentials:
   - Email: `customer@example.com`
   - Password: `customer123`
3. Try to access `http://localhost:3001`

### Expected Results:
- ✅ Redirected back to login or access denied
- ✅ Cannot access admin dashboard with customer account

---

## Test 10: API Endpoints Testing (Optional)

You can test API endpoints directly using a tool like Postman or curl:

### Authentication Endpoints:

1. **Register:**
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"API Test","email":"apitest@example.com","password":"Test1234!"}'
   ```

2. **Login:**
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -c cookies.txt \
     -d '{"email":"customer@example.com","password":"customer123"}'
   ```

3. **Get Current User (requires auth):**
   ```bash
   curl -X GET http://localhost:5000/api/v1/auth/me \
     -H "Cookie: $(cat cookies.txt | grep -o 'refreshToken=[^;]*')" \
     -b cookies.txt
   ```

4. **Logout:**
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/logout \
     -b cookies.txt
   ```

---

## Test 11: Token Refresh

### Steps:
1. Login to the application
2. Wait for the access token to expire (or manually expire it)
3. Make an authenticated request (e.g., navigate to `/account`)
4. Check browser network tab or API logs

### Expected Results:
- ✅ Access token is automatically refreshed using refresh token
- ✅ Request succeeds without requiring re-login
- ✅ User remains authenticated seamlessly

---

## Test 12: Email Verification Resend (API Test)

**Note:** The resend verification endpoint requires authentication. You must be logged in with an unverified account.

### Steps:
1. Register a new account (don't verify it)
2. Login with the unverified account
3. Use API endpoint to resend:
   ```bash
   curl -X POST http://localhost:5000/api/v1/auth/resend-verification \
     -H "Content-Type: application/json" \
     -b cookies.txt
   ```

   **OR** if email is already verified, the API will return:
   ```json
   {
     "code": "ALREADY_VERIFIED",
     "message": "Email is already verified"
   }
   ```

### Expected Results:
- ✅ Success response: `{"message": "Verification email sent"}`
- ✅ New verification token is generated
- ✅ Check API logs for new email sent
- ✅ Old verification tokens are deleted

---

## Common Issues & Troubleshooting

### Issue: "Cannot connect to API"
- **Solution:** Ensure API server is running on port 5000
- Check: `pnpm dev` should show API server started

### Issue: "Database connection error"
- **Solution:** Ensure PostgreSQL is running in Docker
- Check: `docker-compose ps`
- Restart: `pnpm db:down && pnpm db:up`

### Issue: "Token not found" or "Invalid token"
- **Solution:** 
  - Tokens expire after a set time (check `apps/api/src/config.ts`)
  - Generate a new token by requesting reset/verification again
  - Ensure you're using the latest token from database/logs

### Issue: "Email not sending"
- **Solution:** Check API logs - emails are logged to console in development
- Look for: `[EMAIL] Sending verification email to: ...`

### Issue: "Unauthorized" errors
- **Solution:** 
  - Ensure you're logged in
  - Check that cookies are being set/read correctly
  - Clear browser cookies and login again

---

## Testing Checklist

### UI Features:
- [ ] User registration works
- [ ] Email verification works (via token in URL)
- [ ] Login works with verified account
- [ ] Logout works
- [ ] Protected routes redirect unauthenticated users
- [ ] Profile update works (name, phone)
- [ ] Address list displays correctly
- [ ] Password reset flow works (forgot password + reset password pages)
- [ ] Admin dashboard is accessible only to admins

### API Features (Test via API):
- [ ] Password change endpoint works
- [ ] Address create endpoint works
- [ ] Address update endpoint works
- [ ] Address delete endpoint works
- [ ] Email resend verification works
- [ ] Token refresh works automatically
- [ ] All API endpoints return correct responses

### Notes:
- Some features (password change, address CRUD, resend verification) are API-only and don't have UI components yet
- These will be implemented in future milestones or can be added to the account page

---

## Notes

- All passwords in development logs are hashed (Argon2id)
- Email tokens are logged to console in development mode
- Tokens expire after a configurable period (default: 24 hours for email verification, 1 hour for password reset)
- Refresh tokens are stored in httpOnly cookies
- Access tokens are sent in Authorization header

---

## Next Steps

After completing M1 testing:
- ✅ Proceed to **M2: Catalog v1** (Products, Variants, Categories, Admin CRUD)
- ✅ Start building product catalog features
- ✅ Implement admin product management

---

**Happy Testing! 🚀**

