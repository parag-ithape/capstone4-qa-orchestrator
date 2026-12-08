# Test cases: SCRUM-6

Status: APPROVED
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-EVENTHUB-01 | TC-EVENTHUB-001 |
| REQ-EVENTHUB-02 | TC-EVENTHUB-002 |
| REQ-EVENTHUB-03 | TC-EVENTHUB-003 |
| REQ-EVENTHUB-04 | TC-EVENTHUB-004 |
| REQ-EVENTHUB-05 | TC-EVENTHUB-005 |
| REQ-EVENTHUB-06 | TC-EVENTHUB-006 |
| REQ-EVENTHUB-07 | TC-EVENTHUB-007 |
| REQ-EVENTHUB-08 | TC-EVENTHUB-008 |
| REQ-EVENTHUB-09 | TC-EVENTHUB-009 |
| REQ-EVENTHUB-10 | TC-EVENTHUB-010 |
| REQ-EVENTHUB-11 | TC-EVENTHUB-011 |
| REQ-EVENTHUB-12 | TC-EVENTHUB-012 |

Not covered: none

Test data: each run registers a new account with a unique email `qa+<timestamp>@test.com` and password `Test@12345` (8+ chars, uppercase, number, symbol). Never use the public sample credentials shown on the login page.

## Test Scenarios

### 1. Registration
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-EVENTHUB-001 Signed-out user opening the app is redirected to /login
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-01 | **Origin:** new

**Steps:**
1. With no session, open the app root `/`.

**Expected Results:**
- The URL is `/login`.

#### 1.2 TC-EVENTHUB-002 Register link opens "Create your account"
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-02 | **Origin:** new

**Steps:**
1. Open `/login`.
2. Click the "Register" link.

**Expected Results:**
- The URL is `/register`.
- The heading "Create your account" is visible.

#### 1.3 TC-EVENTHUB-003 Weak password shows the password requirements error
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-03 | **Origin:** new

**Steps:**
1. Open `/register`.
2. Enter a unique email `qa+<timestamp>@test.com`.
3. Enter Password `abc` and Confirm Password `abc`.
4. Click "Create Account".

**Expected Results:**
- "Password does not meet the requirements below" is shown.

#### 1.4 TC-EVENTHUB-004 Mismatched Confirm Password shows "Passwords do not match"
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-04 | **Origin:** new

**Steps:**
1. Open `/register`.
2. Enter a unique email `qa+<timestamp>@test.com`.
3. Enter Password `Test@12345` and Confirm Password `Test@99999`.
4. Click "Create Account".

**Expected Results:**
- "Passwords do not match" is shown.

#### 1.5 TC-EVENTHUB-005 Valid details create the account
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-05 | **Origin:** new

**Steps:**
1. Open `/register`.
2. Enter a unique email `qa+<timestamp>@test.com`.
3. Enter Password `Test@12345` and Confirm Password `Test@12345`.
4. Click "Create Account".
5. Sign in on `/login` with the same email and password.

**Expected Results:**
- The account is created: signing in with it succeeds (the user leaves `/login`).

### 2. Sign in, navigation and session
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-EVENTHUB-006 Sign-in with the new account lands on the home page
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-06 | **Origin:** new

**Steps:**
1. Register a new account (as in TC-EVENTHUB-005).
2. Open `/login`, enter the email and password, click "Sign In".

**Expected Results:**
- The URL is the home page `/`.
- "Discover & Book Amazing Events" is visible.
- "Featured Events" is visible.

#### 2.2 TC-EVENTHUB-007 Signed-in nav shows all main links
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-07 | **Origin:** new

**Steps:**
1. Register and sign in with a new account.
2. Look at the navigation bar on the home page.

**Expected Results:**
- The nav shows Home, Events, My Bookings, API Docs, Admin and Logout.

#### 2.3 TC-EVENTHUB-008 Admin menu shows Manage Events and Manage Bookings
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-08 | **Origin:** new

**Steps:**
1. Register and sign in with a new account.
2. Click "Admin" in the nav.

**Expected Results:**
- A menu opens showing Manage Events and Manage Bookings.

#### 2.4 TC-EVENTHUB-009 Reloading keeps the user signed in
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-09 | **Origin:** new

**Steps:**
1. Register and sign in with a new account.
2. Reload the page.

**Expected Results:**
- The user is still signed in: the URL is not `/login` and Logout is still shown in the nav.

### 3. Login validation and logout
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-EVENTHUB-010 Wrong password shows an error and stays on /login
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-10 | **Origin:** new

**Steps:**
1. Register a new account.
2. Open `/login`, enter that email with password `Wrong@12345`, click "Sign In".

**Expected Results:**
- An error is shown.
- The URL stays `/login`.

#### 3.2 TC-EVENTHUB-011 Badly formatted email shows "Enter a valid email"
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-11 | **Origin:** new

**Steps:**
1. Open `/login`.
2. Enter Email `not-an-email` and Password `Test@12345`, click "Sign In".

**Expected Results:**
- "Enter a valid email" is shown.

#### 3.3 TC-EVENTHUB-012 Logout ends the session and /bookings redirects to /login
**Type:** UI | **Priority:** High | **Covers:** REQ-EVENTHUB-12 | **Origin:** new

**Steps:**
1. Register and sign in with a new account.
2. Click "Logout".
3. Open `/bookings`.

**Expected Results:**
- The URL is `/login` (session ended).
