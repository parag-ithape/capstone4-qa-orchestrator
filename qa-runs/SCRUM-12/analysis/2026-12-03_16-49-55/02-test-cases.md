# Test cases: SCRUM-12

Status: APPROVED-AUTO
> ⚠ AUTO RUN: produced end to end without human approval. Please check the outputs.
<!-- Reviewer: edit or delete test cases as needed, then change DRAFT to APPROVED. -->

## Coverage
| REQ-ID | Test cases |
|---|---|
| REQ-SCRUM-12-01 | TC-SCRUM-12-001 |
| REQ-SCRUM-12-02 | TC-SCRUM-12-002 |
| REQ-SCRUM-12-03 | TC-SCRUM-12-005 |
| REQ-SCRUM-12-04 | TC-SCRUM-12-006 |
| REQ-SCRUM-12-05 | TC-SCRUM-12-007 |
| REQ-SCRUM-12-06 | TC-SCRUM-12-003 |
| REQ-SCRUM-12-07 | TC-SCRUM-12-004 |
| REQ-SCRUM-12-08 | TC-SCRUM-12-008 |
| REQ-SCRUM-12-09 | TC-SCRUM-12-009, TC-SCRUM-12-010 |
| REQ-SCRUM-12-10 | TC-SCRUM-12-011, TC-SCRUM-12-012 |
| REQ-SCRUM-12-11 | TC-SCRUM-12-013, TC-SCRUM-12-014 |
| REQ-SCRUM-12-12 | TC-SCRUM-12-015 |

Not covered: none

## Test Scenarios

### 1. Register
**Seed:** `tests/seed.spec.ts`

#### 1.1 TC-SCRUM-12-001 Register with a new unique email returns 201 and a token
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-01 | **Origin:** new

**Preconditions:** A unique email for each run; cleanup: none.

**Steps:**
1. Send POST /auth/register with a new unique email and a valid password (not printed).

**Expected Results:**
- POST /auth/register returns 201.
- The response has success=true.
- The response contains a token.

#### 1.2 TC-SCRUM-12-002 Register with an already registered email returns 400
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-02 | **Origin:** new

**Preconditions:** A unique email for each run; cleanup: none.

**Steps:**
1. Send POST /auth/register with a new unique email and a valid password.
2. Send POST /auth/register again with the same email.

**Expected Results:**
- The second POST /auth/register returns 400.

#### 1.3 TC-SCRUM-12-003 Register with a badly formatted email returns 400
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-06 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send POST /auth/register with a badly formatted email (for example without @) and a valid password.

**Expected Results:**
- POST /auth/register returns 400.

#### 1.4 TC-SCRUM-12-004 Register with a password under 6 characters returns 400
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-07 | **Origin:** new

**Preconditions:** A unique email for each run; cleanup: none.

**Steps:**
1. Send POST /auth/register with a unique email and a password of 5 characters.

**Expected Results:**
- POST /auth/register returns 400.

### 2. Login
**Seed:** `tests/seed.spec.ts`

#### 2.1 TC-SCRUM-12-005 Login with valid credentials returns 200, token and user
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-03 | **Origin:** new

**Preconditions:** A unique email for each run, registered via POST /auth/register; cleanup: none.

**Steps:**
1. Register a new unique email via POST /auth/register.
2. Send POST /auth/login with the same email and password.

**Expected Results:**
- POST /auth/login returns 200.
- The response has success=true.
- The response contains a token.
- The response contains user.id and user.email.

#### 2.2 TC-SCRUM-12-006 Login with a wrong password returns 400
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-04 | **Origin:** new

**Preconditions:** A unique email for each run, registered via POST /auth/register; cleanup: none.

**Steps:**
1. Register a new unique email via POST /auth/register.
2. Send POST /auth/login with that email and a different password.

**Expected Results:**
- POST /auth/login returns 400.

#### 2.3 TC-SCRUM-12-007 Login with an email that has no account returns 404
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-05 | **Origin:** new

**Preconditions:** A unique email for each run that is never registered; cleanup: none.

**Steps:**
1. Send POST /auth/login with that unregistered email and any password.

**Expected Results:**
- POST /auth/login returns 404.

### 3. Current user
**Seed:** `tests/seed.spec.ts`

#### 3.1 TC-SCRUM-12-008 GET /auth/me with a valid token returns the registered email
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-08 | **Origin:** new

**Preconditions:** A unique email for each run, registered via POST /auth/register; cleanup: none.

**Steps:**
1. Register a new unique email via POST /auth/register and keep the token.
2. Send GET /auth/me with header `Authorization: Bearer <token>`.
3. Log in with the same credentials via POST /auth/login and send GET /auth/me with the login token.

**Expected Results:**
- GET /auth/me returns 200 with the same email that was registered.
- With the login token, GET /auth/me returns 200 with the same email.

#### 3.2 TC-SCRUM-12-009 GET /auth/me with no token returns 401
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-09 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /auth/me without an Authorization header.

**Expected Results:**
- GET /auth/me returns 401.

#### 3.3 TC-SCRUM-12-010 GET /auth/me with a bad token returns 401
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-09 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /auth/me with header `Authorization: Bearer bad`.

**Expected Results:**
- GET /auth/me returns 401.

### 4. Protected routes
**Seed:** `tests/seed.spec.ts`

#### 4.1 TC-SCRUM-12-011 GET /events with no token returns 401
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-10 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /events without an Authorization header.

**Expected Results:**
- GET /events returns 401.

#### 4.2 TC-SCRUM-12-012 GET /events with a bad token returns 401
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-10 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /events with header `Authorization: Bearer bad`.

**Expected Results:**
- GET /events returns 401.

#### 4.3 TC-SCRUM-12-013 GET /bookings with no token returns 401
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-11 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /bookings without an Authorization header.

**Expected Results:**
- GET /bookings returns 401.

#### 4.4 TC-SCRUM-12-014 GET /bookings with a bad token returns 401
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-11 | **Origin:** new

**Preconditions:** none

**Steps:**
1. Send GET /bookings with header `Authorization: Bearer bad`.

**Expected Results:**
- GET /bookings returns 401.

### 5. Response time
**Seed:** `tests/seed.spec.ts`

#### 5.1 TC-SCRUM-12-015 Auth API responses arrive within 2 seconds
**Type:** API | **Priority:** High | **Covers:** REQ-SCRUM-12-12 | **Origin:** new

**Preconditions:** A unique email for each run; cleanup: none.

**Steps:**
1. Send POST /auth/register with a new unique email and measure the response time.
2. Send POST /auth/login with the same credentials and measure the response time.
3. Send GET /auth/me with the token and measure the response time.

**Expected Results:**
- Each response arrives within 2 seconds.
