---
source: inputs/eventhub/EventHub Requirements - EH-01 to EH-18.pdf
pages: 12
---

[[Page 1]]
EventHub Requirements – EH-01 to EH-18
Nov 29, 2026 · @Vishab · updated Dec 8, 2026 (EH-11 to EH-18 added)
These 18 stories (10 UI, 8 API) are the task set for the Capstone 4 pipeline. EH-01 to EH-10 are the
original sample set; EH-11 to EH-18 add coverage for pagination, session handling, featured data,
booking edge cases, account isolation, validation boundaries, booking filters and the API contract. Each
story is a complete end-to-end journey: it sets up its own data, walks the whole flow, checks the result
in both the UI and the data, and cleans up after itself. EH-01 to EH-10 were checked in the logged-in app
and its Swagger docs on 29 Nov 2026.
Story index
ID Title Type Priority End-to-end flow Suggested fault (for P3)
EH-01 Register, log in and
log out
UI High Register → log in → home → reload → log
out → redirected to login
Changed locator
EH-02 Create an event and
find it
UI High Create event → All Events table → search
and filters → event page
Timing (300 ms search
delay)
EH-03 Book a ticket UI High Book Now → quantity → form → confirm
→ My Bookings → seats drop
Changed locator (Book
Now)
EH-04 Check refund and
cancel a booking
UI High My Bookings → details → refund check →
cancel → seats restored
Timing (4 s refund
check)
EH-05 Edit, delete and
replace events
UI Medium Edit → delete → bookings removed →
featured read-only → 7th replaces oldest
Changed locator
EH-06 Manage bookings
and reset the
sandbox
UI Medium Manage Bookings → filter → view → cancel
→ clear all → 10th replaces oldest
Timing (confirm dialog)
EH-07 Auth API: register,
log in, protect
routes
API High Register → log in → /auth/me → 401s →
error codes
Changed status code
EH-08 Events API: full
lifecycle
API High Create → get → list and filter → update →
validation → delete → 404
Renamed field
EH-09 Bookings API: create
and look up
API High Create event → book → price and seats →
by ref, id, list → validation
Renamed field
(bookingRef)
EH-10 Bookings API:
cancel, cascade,
limits
API High Cancel → seats restored → 404 → clear all
→ cascade → 9-booking limit
Real-bug candidate (see
findings)
EH-11 Paginate events,
bookings and admin
tables
UI Medium Seed data → /events pages → filters across
pages → My Bookings → Manage Bookings
→ totals vs API
Changed locator
(pagination)
EH-12 Protect routes and
handle bad sessions
UI High Deep links signed out → log in → remove or
tamper token → logout → Back
Timing (redirect)

[[Page 2]]
ID Title Type Priority End-to-end flow Suggested fault (for P3)
EH-13 Home page
featured events and
navigation
UI Medium Home → featured cards vs API → open
event → city filter → nav links
Real-bug candidate
(findings 2, 4, 5)
EH-14 Booking form limits,
last seats, double
submit
UI High 5-seat event → stepper max → book all →
SOLD OUT → double click → race with API
Timing (double submit)
EH-15 Sandbox isolation
between two
accounts
API +
UI
High User A data → User B reads, edits, deletes,
books → 404s → UI as User B
Changed status code
EH-16 Events API:
validation, featured
read-only, 6-event
limit
API High Bad fields → 400s → PUT rules → featured
PUT/DELETE → 7th event replaces oldest
Renamed field
EH-17 Bookings API: list,
filters and
pagination
API Medium 8 bookings on 2 events → limit and page →
bad paging → eventId and status filters
Renamed field
(totalPages)
EH-18 API contract:
schemas, error
shape, health
API High /health and /config → schema types →
bookingRef pattern → error shape → 404
and bad JSON
Real-bug candidate
(findings 1, 3, 7)
UI stories
Each block is ready to paste into a Jira ticket. Quoted text is the exact copy the app shows, so the
generator can assert on it. The format adds two lines to the plan's: Preconditions (data set up through
the API before the UI flow) and Cleanup. P1 should add both to planning-rules.md.
# EH-01: Register, log in and log out
Type: UI
Priority: High
Story: As a new user I want to create an account, log in and log out so that I get my own private
EventHub sandbox.
Preconditions: a unique email for each run (for example qa+<timestamp>@test.com).
Acceptance criteria:
1. Opening the app while signed out redirects to /login
2. "Register" opens "Create your account"; a password without 8+ characters, an uppercase letter, a
number and a symbol shows "Password does not meet the requirements below"
3. A different Confirm Password shows "Passwords do not match"
4. Valid details on "Create Account" create the account
5. Signing in with the new account lands on the home page showing "Discover & Book Amazing Events"
and "Featured Events"
6. The nav shows Home, Events, My Bookings, API Docs, Admin and Logout; Admin opens a menu with
Manage Events and Manage Bookings
7. Reloading the page keeps the user signed in
8. A wrong password shows an error and the user stays on /login; a badly formatted email shows
"Enter a valid email"
9. Logout ends the session; opening /bookings afterwards redirects to /login
Cleanup: none (each account is its own sandbox).

[[Page 3]]
# EH-02: Create an event and find it
Type: UI
Priority: High
Story: As a logged-in user I want to add my own event and then find it by search and filters so that
I can test bookings against data I control.
Preconditions: logged in; fewer than 6 custom events (otherwise the oldest is replaced).
Acceptance criteria:
1. Admin > Manage Events shows the "+ New Event" form with Title, Description, Category, City,
Venue, Event Date & Time, Price ($), Total Seats and Image URL (optional)
2. Submitting the empty form shows "Title is required", "Venue is required", "City is required" and
"Event date is required"; a past date shows "Must be a future date"
3. A valid event (unique title, Workshop, Pune, future date, 20 seats) shows "Event created!" and
appears in the All Events table with seats 20/20
4. On Events, typing part of the title into "Search events, venues…" shows only that event (results
update about 300 ms after typing stops)
5. Category Workshop plus City Pune still shows the event; a combination that doesn't match shows
"No events found"
6. The filters are kept in the URL (search, category, city), so a reload shows the same results
7. "Clear filters" brings back the full list
8. Opening the event shows the same title, venue, city, date, "Price per ticket" and "20 / 20 seats"
Cleanup: delete the event through the API.
# EH-03: Book a ticket
Type: UI
Priority: High
Story: As a logged-in user I want to book tickets for an event so that I get a booking confirmation.
Preconditions: logged in; a custom event created through the API with a known price and 20 seats
(featured events have only a few seats left).
Acceptance criteria:
1. User can select an event and quantity: "Book Now" on the event card opens the event page; the - /
+ stepper starts at 1 and stops at "(max N)", where N is the lower of 10 and the seats left
2. The summary shows "$price x N tickets" and a Total equal to price x quantity
3. Submitting with bad details shows "Name must be at least 2 chars", "Enter a valid email" and
"Enter a valid 10-digit phone"
4. Booking shows a confirmation with booking ID: "Booking Confirmed!" with a Booking Ref (the live
app returned "Q-7UY9UJ", not the documented EVT-XXXXXX; see finding 7), the customer, the ticket
count and the total
5. Booking appears in My Bookings: "View My Bookings" shows a booking card with the same Booking Ref
and total
6. Back on the event page, the available seats dropped by the quantity booked
7. An event with 0 seats left shows "SOLD OUT" and cannot be booked
Cleanup: delete the event through the API (its bookings are deleted with it).
# EH-04: Check refund eligibility and cancel a booking
Type: UI
Priority: High
Story: As a logged-in user I want to see a booking's details, check whether it is refundable and
cancel it so that I can free seats I no longer need.
Preconditions: a custom event with two bookings made through the API, one for 1 ticket and one for 3
tickets.
Acceptance criteria:
1. My Bookings lists both bookings as cards with booking ID, event and total

[[Page 4]]
2. "View Details" opens /bookings/{id} with Event Details, Customer Details, Payment Summary ("Total
Paid" = price x tickets) and Booking Information (Booked on, Booking ID)
3. On the 1-ticket booking, "Check eligibility for refund?" shows "Checking your refund
eligibility..." for about 4 seconds, then "Eligible for refund. Single-ticket bookings qualify for a
full refund."
4. On the 3-ticket booking, the same check ends with "Not eligible for refund. Group bookings (3
tickets) are non-refundable."
5. On the 3-ticket booking, "Cancel Booking" asks for confirmation ("This action cannot be
undone."); "Yes, cancel it" shows "Booking cancelled successfully"
6. The cancelled booking is gone from My Bookings, and the event's available seats go back up by 3
7. Opening the cancelled booking's URL shows "Booking not found"; "<- Back to My Bookings" returns
to the list
Cleanup: delete the event through the API.
# EH-05: Edit, delete and replace custom events
Type: UI
Priority: Medium
Story: As a logged-in user I want to edit and delete my events so that my test data stays accurate.
Preconditions: a custom event with one booking, both created through the API.
Acceptance criteria:
1. "Edit" loads the event into the form; changing the price and saving shows "Event updated!", and
the new price shows in the table and on the event page
2. "Cancel edit" leaves the event unchanged
3. "Delete" asks for confirmation ("This action cannot be undone."); confirming shows "Event
deleted" and removes it from the table and from Events
4. The deleted event's booking is gone from My Bookings too
5. Featured events show "Read-only" in the table and have no Edit or Delete buttons
6. With 6 custom events, adding a 7th replaces the oldest one: the newest 6 remain and the oldest is
gone
Cleanup: delete the remaining custom events through the API.
# EH-06: Manage bookings and reset the sandbox
Type: UI
Priority: Medium
Story: As a logged-in user I want to review all bookings and reset my data so that every test run
starts clean.
Preconditions: a custom event with three bookings made through the API.
Acceptance criteria:
1. Admin > Manage Bookings shows "3 total bookings" with each booking's reference, event, customer,
tickets, total, status and booking date
2. The status filter (All Statuses, Confirmed, Cancelled) shows only matching bookings; no match
shows "No bookings found"
3. "View" opens that booking's details page
4. "Cancel" asks for confirmation, then shows "Booking cancelled" and the total drops to 2
5. On My Bookings, "Clear all bookings" opens the browser dialog "Clear all your bookings? This
cannot be undone."; accepting it leaves "No bookings yet"
6. With 9 bookings, making a 10th replaces the oldest one; the count stays at 9
Cleanup: clear all bookings and delete the event through the API.
# EH-11: Paginate events, bookings and admin tables
Type: UI

[[Page 5]]
Priority: Medium
Story: As a logged-in user I want long lists to be split into pages so that I can move through
events and bookings without losing my place.
Preconditions: logged in; 6 custom events and 9 bookings created through the API so the lists go
past one page together with the featured events where possible.
Acceptance criteria:
1. /events shows at most 12 event cards per page; when there are more, pagination controls appear
and the next page shows the remaining events with no card repeated
2. Changing page keeps the active search, category and city filters, and the filters plus page
survive a reload
3. Applying a filter that narrows results to one page hides or disables the next-page control
4. /bookings (My Bookings) shows at most 10 booking cards per page
5. /admin/bookings (Manage Bookings) shows at most 15 rows per page, and the "N total bookings"
count matches the API total, not the rows on the current page
6. Previous is disabled on page 1 and Next is disabled on the last page
7. The total across all pages equals GET /events and GET /bookings totals from the API
Cleanup: DELETE /bookings, then delete the custom events through the API.
# EH-12: Protect routes and handle bad or missing sessions
Type: UI
Priority: High
Story: As a user I want every private page to require a valid session so that nobody can reach my
sandbox without logging in.
Preconditions: a registered test account; one custom event and one booking created through the API
(to get real ids for deep links).
Acceptance criteria:
1. While signed out, opening /, /events, /events/{id}, /bookings, /bookings/{id}, /admin/events
and /admin/bookings each redirects to /login
2. After logging in, the token is stored in localStorage under eventhub_token
3. Removing eventhub_token from localStorage and reloading any private page redirects to /login
4. Replacing eventhub_token with a malformed or tampered value and reloading redirects to /login (no
blank page, no crash, no data shown)
5. Logout removes eventhub_token from localStorage
6. Browser Back after Logout does not show the previous private page's data
7. Opening /register or /login while already signed in does not show another user's data (record
whether it redirects to home)
Cleanup: delete the event through the API.
# EH-13: Home page featured events and navigation
Type: UI
Priority: Medium
Story: As a logged-in user I want the home page to show valid featured events and working navigation
so that I can start booking straight away.
Preconditions: logged in.
Acceptance criteria:
1. Home shows "Discover & Book Amazing Events" and a "Featured Events" section with the 3 featured
events (isStatic: true from GET /events)
2. Each featured card shows title, venue, city, date, price and seats left, and these match GET
/events/{id}
3. Clicking a featured card (or its Book Now) opens /events/{id} for that event
4. Featured event dates are in the future and the card shows the year (today the 3 featured events
are dated 18 Apr, 12 Jul and 20 Oct 2026 with no year: finding 2)

[[Page 6]]
5. A past-dated event cannot be booked (same rule as the event form's "Must be a future date":
finding 5)
6. Every featured event can be found with the All Cities filter set to its own city (today
"Hollywood Monsoon Night" has city Los Angeles, a Mumbai venue, and Los Angeles is missing from the
filter: finding 4)
7. Nav links Home, Events, My Bookings and API Docs each open the right page; API Docs opens the
EventHub API Docs (Swagger)
Cleanup: none (read-only; do not book featured events).
Note: AC 4-6 are expected to fail today and back findings 2, 4 and 5.
# EH-14: Booking form limits, last seats and double submit
Type: UI
Priority: High
Story: As a logged-in user I want the booking form to respect the seats left and only book once per
click so that I never overbook or get charged twice.
Preconditions: logged in; a custom event created through the API with price 250 and 5 total seats.
Acceptance criteria:
1. With 5 seats left the stepper stops at "(max 5)"; + is disabled at the max and - is disabled at 1
2. The Total updates on every stepper change and always equals price x quantity
3. Booking all 5 seats shows "Booking Confirmed!"; the event page then shows "SOLD OUT" and the
booking form is not available
4. GET /events/{id} shows availableSeats 0 after step 3
5. Double-clicking "Confirm Booking" creates only one booking (My Bookings and GET /bookings?
eventId={id} show one booking, seats drop by the quantity once)
6. The Confirm Booking button is disabled or shows a loading state while the request is in flight
7. If another client books the last seats through the API while the form is open, submitting shows
an error (not enough seats) instead of a confirmation, and seats never go below 0
Cleanup: delete the event through the API.
API stories
Base URL is https://api.eventhub.rahulshettyacademy.com/api. Every event and booking call
needs Authorization: Bearer <token> and returns 401 without it, even though Swagger only
marks /auth/me as protected. Per the team's quality rules, each API test checks status, key fields and
response time; the limit here is 2 s (live calls took about 130 ms).
# EH-07: Auth API - register, log in and protect routes
Type: API
Priority: High
Story: As an API client I want to register, log in and use my token so that only I can reach my
sandbox data.
Preconditions: a unique email for each run.
Acceptance criteria:
1. POST /auth/register returns 201 with success=true and a token
2. Registering the same email again returns 400
3. POST /auth/login returns 200 with success=true, token, user.id and user.email
4. A wrong password returns 400; an email with no account returns 404; a badly formatted email or a
password under 6 characters returns 400
5. GET /auth/me with the token returns 200 and the same email
6. GET /auth/me, GET /events and GET /bookings with no token or a bad token return 401
7. Every response arrives within 2 seconds

[[Page 7]]
Cleanup: none.
# EH-08: Events API - full lifecycle
Type: API
Priority: High
Story: As an API client I want to create, read, update and delete events so that I can manage test
data without the UI.
Preconditions: a valid token.
Acceptance criteria:
1. POST /events with all required fields returns 201, and availableSeats equals totalSeats
2. GET /events/{id} returns 200 with id, title, category, venue, city, eventDate, price, totalSeats,
availableSeats and isStatic=false; price matches the value sent (the API returns it as a string)
3. GET /events?search=<title> returns it; category and city filters return only matching events;
pagination has total, page, limit and totalPages
4. PUT /events/{id} with a new price returns 200, and a GET shows the new price
5. POST /events missing a required field returns 400 with error "Validation failed" and a details
entry naming the field
6. GET, PUT or DELETE on an unknown id returns 404 with error "Event with id <id> not found"
7. DELETE /events/{id} returns 200, and a GET on it then returns 404
Cleanup: delete any event the test created.
# EH-09: Bookings API - create and look up
Type: API
Priority: High
Story: As an API client I want to book tickets and look the booking up so that I can confirm seats
and prices are right.
Preconditions: a valid token; a custom event created through POST /events with price 500 and 20
seats.
Acceptance criteria:
1. POST /bookings for 2 tickets returns 201 with status "confirmed" and a bookingRef ending in a 6-
character code (the live API returned "Q-7UY9UJ", not the EVT-XXXXXX that Swagger documents; see
finding 7)
2. totalPrice is 1000 (price x quantity; the API returns it as the string "1000")
3. GET /events/{id} shows availableSeats dropped from 20 to 18
4. GET /bookings/ref/{bookingRef} and GET /bookings/{id} return the same booking, with the event
included
5. GET /bookings?eventId={id} lists only this event's bookings
6. These each return 400: quantity 0 or 11, customerName under 2 characters, customerPhone under 10
characters, a badly formatted customerEmail, and quantity above availableSeats; each error lists the
field in details, for example "Quantity must be an integer between 1 and 10"
7. An eventId that does not exist returns 404; an unknown booking ref or id returns 404
Cleanup: delete the event (its bookings are deleted with it).
# EH-10: Bookings API - cancel, cascade and limits
Type: API
Priority: High
Story: As an API client I want cancelling and cleanup to release seats correctly so that seat counts
always stay accurate.
Preconditions: a valid token; a custom event with 20 seats.
Acceptance criteria:
1. After booking 3 tickets, DELETE /bookings/{id} returns 200 and availableSeats goes back to 20

[[Page 8]]
2. GET /bookings/{id} after cancelling returns 404
3. DELETE on the same id again returns 404
4. Deleting an event that has bookings returns 200, and those bookings no longer appear in GET
/bookings
5. DELETE /bookings (clear all; used by the UI but missing from Swagger) leaves GET /bookings with 0
results
6. With 9 bookings, a 10th POST /bookings succeeds and the oldest booking is removed; the total
stays at 9 and the removed booking's seats are returned to its event
Cleanup: DELETE /bookings, then delete the event.
# EH-15: Sandbox isolation between two accounts (API + UI)
Type: API (with UI check)
Priority: High
Story: As a user I want my events and bookings to be visible only to me so that another account can
never read or change my data.
Preconditions: two accounts, User A and User B, each with its own token; User A has one custom event
and one booking created through the API.
Acceptance criteria:
1. GET /events with User B's token does not list User A's custom event (featured events are shared
and do appear)
2. GET /events/{A's event id} with User B's token returns 404
3. PUT and DELETE /events/{A's event id} with User B's token return 404 (or 403), and a GET with
User A's token shows the event unchanged
4. GET /bookings with User B's token does not include User A's booking
5. GET /bookings/{A's booking id} and GET /bookings/ref/{A's bookingRef} with User B's token return
404
6. DELETE /bookings/{A's booking id} with User B's token returns 404, and User A's booking and seat
count are unchanged
7. DELETE /bookings (clear all) with User B's token leaves User A's bookings untouched
8. POST /bookings by User B against User A's event id returns 404
9. UI: logged in as User B, /events, /bookings, /admin/events and /admin/bookings show none of User
A's data, and opening /bookings/{A's booking id} shows "Booking not found"
10. Every response arrives within 2 seconds
Cleanup: as User A, DELETE /bookings, then delete the event.
# EH-16: Events API - field validation, featured read-only and 6-event limit
Type: API
Priority: High
Story: As an API client I want the events API to reject bad data, protect featured events and
enforce the custom-event limit so that test data stays valid.
Preconditions: a valid token; no custom events on the account.
Acceptance criteria:
1. POST /events returns 400 "Validation failed" with the field named in details for each of:
negative price, totalSeats 0, negative totalSeats, non-numeric price, past eventDate, invalid
eventDate format, empty title
2. A free event (price 0) is accepted or rejected consistently with the UI form (record which)
3. PUT /events/{id} with a past eventDate or a negative price returns 400 and the event is unchanged
4. PUT /events/{id} with totalSeats lower than the seats already booked returns 400 (or keeps
availableSeats at 0 or above; never negative)
5. PUT and DELETE on a featured event (isStatic: true) are rejected and the event is unchanged (open
question: the UI marks them read-only)

[[Page 9]]
6. With 6 custom events, a 7th POST /events returns 201, the oldest custom event is removed (GET on
it returns 404) and GET /events shows 6 custom events
7. The replaced event's bookings follow the cascade rule (they are gone from GET /bookings)
8. Every response arrives within 2 seconds
Cleanup: DELETE /bookings, then delete all custom events.
# EH-17: Bookings API - list, filters and pagination
Type: API
Priority: Medium
Story: As an API client I want to list bookings with filters and pages so that I can find bookings
without fetching everything.
Preconditions: a valid token; two custom events (A and B) created through the API; 5 bookings on
event A and 3 on event B.
Acceptance criteria:
1. GET /bookings returns 200 with 8 bookings and pagination fields total, page, limit and totalPages
2. GET /bookings?limit=3 returns 3 bookings and totalPages 3; page=2 and page=3 return the rest with
no booking repeated
3. A page past the last page returns 200 with an empty list (not an error)
4. page=0, a negative page, limit=0 or a non-numeric limit returns 400 or falls back to defaults
(record which; must not return 500)
5. GET /bookings?eventId={A} returns only event A's 5 bookings; combined with limit=2 the total
stays 5
6. GET /bookings?status=confirmed returns all 8; status=cancelled returns 0 because cancel deletes
the booking (finding 6)
7. An unknown eventId filter returns 200 with an empty list
8. Bookings are sorted newest first (record the actual order)
9. Every response arrives within 2 seconds
Cleanup: DELETE /bookings, then delete both events.
# EH-18: API contract - response schemas, error shape and health check
Type: API
Priority: High
Story: As an API client I want every response to match the Swagger contract so that clients and test
agents built from the docs work without guesswork.
Preconditions: a valid token; one custom event and one booking created through the API.
Acceptance criteria:
1. GET /health returns 200 with status "ok", a valid ISO timestamp and dbStatus "connected" without
a token
2. GET /config returns 200 with showExploreLinks as a boolean, without a token
3. Event responses match the Swagger Event schema: all documented fields present with the documented
types; price is a number (today it is a string: finding 1)
4. Booking responses match the Swagger Booking schema; totalPrice is a number (finding 1)
5. bookingRef matches the documented EVT-XXXXXX pattern (today it is like "Q-7UY9UJ": finding 7)
6. Every 4xx response has the same shape: success=false, an error message and, for validation
errors, a details list naming each field
7. Unknown routes (for example GET /api/unknown) return 404 JSON, not an HTML page or 500
8. Malformed JSON in a POST body returns 400, not 500
9. Swagger marks /events and /bookings as protected, matching the 401s they return (finding 3)
10. Every response has Content-Type application/json and arrives within 2 seconds
Cleanup: delete the event (its booking is deleted with it).
Note: AC 3, 4, 5 and 9 are expected to fail today and back findings 1, 3 and 7.

[[Page 10]]
Sandbox and test data rules
Each account is its own isolated sandbox, and every story sets up and removes its own data. UI stories
create their preconditions through the API, so runs stay fast, independent and repeatable.
• Limits: 9 bookings and 6 custom events per account. At either limit, adding one more silently
replaces the oldest entry, so a missing cleanup shows up later as data that has vanished.
• Cleanup: DELETE /bookings clears all bookings (the UI's "Clear all bookings"). Deleting an event
also deletes its bookings.
• Featured events (isStatic: true) are shared and read-only, and two of the three have only 8 seats
left. Book only against events the test creates.
• Login state: the token lives in localStorage under eventhub_token and is valid for 7 days. The
seed test can log in once and save storageState for the rest.
• Accounts: register a team test account (or one per run for EH-01). EH-15 needs a second
account (User B). The login page flags the public sample credentials, so don't use them.
Credentials go in .env only.
• Passwords: the register form needs 8+ characters with an uppercase letter, a number and a
symbol. The API accepts a minimum of 6.
• Unique data: give every created event a unique title (for example with a timestamp) so search
assertions never match leftovers.
• Seeding many records (EH-11, EH-17): stay within the 6-event and 9-booking limits, or the
oldest records are replaced mid-test.
UI reference: pages and test IDs
The app ships stable data-testid hooks, so getByTestId is a safe second choice after getByRole in
locator-rules.md.
Route Page Stories Test IDs and key controls
/login Sign in to EventHub EH-01, EH-12 labels Email, Password; button Sign In; link Register
/register Create your account EH-01, EH-12 register-email, register-password, register-btn; Confirm
Password
/ Home: "Discover &
Book Amazing Events",
Featured Events
EH-01, EH-12, EH-
13
nav links Home, Events, My Bookings, API Docs; buttons
Admin (menu: Manage Events, Manage Bookings) and
Logout
/events Upcoming Events, 12
per page
EH-02, EH-03, EH-
11, EH-13, EH-15
event-card, book-now-btn; textbox "Search events,
venues…"; selects All Categories, All Cities; Clear filters
/events/{id} Event details and
booking form
EH-02, EH-03, EH-
12, EH-14
customer-email; Full Name, Phone Number; - / + ticket
stepper; Confirm Booking
/bookings My Bookings, 10 per
page
EH-03, EH-04, EH-
06, EH-11, EH-15
booking-card, booking-id, cancel-booking-btn, confirm-
dialog-yes; View Details; Clear all bookings
/bookings/{id} Booking details and
refund check
EH-04, EH-12, EH-
15
check-refund-btn, refund-spinner, refund-result; Cancel
Booking

[[Page 11]]
Route Page Stories Test IDs and key controls
/admin/events + New Event form and
All Events table
EH-02, EH-05, EH-
12, EH-15
admin-event-form, event-title-input, add-event-btn,
event-table-row, edit-event-btn, delete-event-btn
/admin/bookings Manage Bookings, 15
per page
EH-06, EH-11, EH-
12, EH-15
status select (All Statuses, Confirmed, Cancelled); View,
Cancel; confirm-dialog-yes
Success messages appear as toasts that close after 4.5 s, so assert on them right after the action. The
pagination controls for EH-11 have no documented test IDs yet; record them on the first run.
API reference: endpoints and status codes
This comes from the EventHub Swagger docs (OpenAPI 3.0, v1.0.0). The token is a JWT valid for 7 days.
Method and path Token Stories Success Errors
POST /auth/register no EH-01, EH-07 201 400 bad email, short password or
email taken
POST /auth/login no EH-07, seed 200 400 wrong password, 404 no
account
GET /auth/me yes EH-07 200 401
GET /events (category, city,
search, page, limit)
yes EH-08, EH-13, EH-15 200 401
POST /events yes EH-08, EH-16, UI setup 201 400 validation, 401
GET /events/{id} yes EH-08, EH-09, EH-10, EH-
15, EH-18
200 404 "Event with id N not found"
PUT /events/{id} yes EH-08, EH-15, EH-16 200 400, 404
DELETE /events/{id} (also deletes
its bookings)
yes EH-08, EH-10, EH-15, EH-
16, cleanup
200 404
POST /bookings yes EH-09, EH-10, EH-15, UI
setup
201 400 validation or not enough
seats, 404 event
GET /bookings (eventId, status,
page, limit)
yes EH-09, EH-10, EH-15, EH-
17
200 401
GET /bookings/ref/{ref} yes EH-09, EH-15 200 404
GET /bookings/{id} yes EH-09, EH-10, EH-15 200 404
DELETE /bookings/{id} yes EH-10, EH-15 200 404
DELETE /bookings (clear all; not in
Swagger)
yes EH-10, EH-15, cleanup 200
(expected)
-
GET /health, GET /config no EH-18, runner pre-check 200 -
Validation rules: customerName needs at least 2 characters, customerPhone at least 10 digits, and
quantity 1 to 10 (the UI also caps it at the seats left). An event needs title, category, venue, city,
eventDate, price and totalSeats. The runner can call GET /health before a run and stop early if dbStatus
isn't "connected" (rechecked 8 Dec 2026: {"status":"ok","dbStatus":"connected"}; /config returns
{"showExploreLinks":false}).

[[Page 12]]
Findings and open questions
Exploring the logged-in app turned up seven things that look like defects or doc gaps. Any of them can
serve as the plan's real app bug that the healer must NOT fix. EH-13 and EH-18 now assert on findings 1
to 5 and 7 directly.
# Finding Where Why it matters
1 price and totalPrice come back as strings ("500"),
but Swagger says they're numbers
/events, /bookings Strict schema checks fail; tests must
compare them as numbers
2 All 3 featured "Upcoming Events" are dated before
today (18 Apr, 12 Jul, 20 Oct 2026), and cards show no
year
/events Past events are still listed and
bookable
3 Swagger marks only /auth/me as protected, but
/events and /bookings return 401 without a token
API docs Agents that follow the docs will miss
auth
4 "Hollywood Monsoon Night — Los Angeles" has city
Los Angeles and a Mumbai venue, and Los Angeles
isn't in the city filter
Featured data The city filter can never find it
5 The event form rejects past dates, yet the featured
events are in the past
/admin/events Inconsistent rule
6 Cancel permanently deletes the booking (GET then
returns 404), so the "Cancelled" status filter in
Manage Bookings can never show anything
Bookings Dead filter; the schema's "cancelled"
status is never used
7 bookingRef came back as "Q-7UY9UJ" for an event
titled "QA Probe…", but Swagger promises EVT-
XXXXXX
POST /bookings Strongest real-bug candidate: a clear,
checkable mismatch the healer must
not "fix" by loosening the assertion
On 29 Nov I ran one throwaway booking through the API: create event, book 1 ticket, cancel, delete
event. Confirmed: seats drop 20 → 19 on booking and return to 20 on cancel; GET by id or ref returns
404 after cancel; a second DELETE returns 404; deleting the event returns 200 "Event deleted
successfully". Bugs raised from later runs: SCRUM-21 (POST /auth/login returns 400, not 404, for an
unknown email) and SCRUM-24 (delete-event dialog wording differs from EH-05 AC3). Still open:
• ☐ bookingRef rule (EH-03, EH-09, EH-18): is the prefix the event title's first letter? Book against
a second event to confirm, then decide whether to report it as the real bug.
• ☐ Limit replacement (EH-06, EH-10): when the 10th booking pushes out the oldest, does that
booking's event get its seats back?
• ☐ Featured events through the API (EH-08, EH-16): can PUT or DELETE change a featured
event? The UI marks them read-only.
• ☐ Logout (EH-01, EH-12): confirm Logout lands on /login.
• ☐ API timing (EH-07 to EH-10, EH-15 to EH-18): is 2 s the threshold the team wants?
• ☐ Cross-account access (EH-15): does another account's id return 404 or 403?
• ☐ Paging edge cases (EH-17): do page=0 and limit=0 return 400 or fall back to defaults?

