# SCRUM-16: Browse and search upcoming events

- Key: SCRUM-16
- Type: Story
- Status: To Do
- Priority: Medium
- Labels: eventhub, qa-orch

## Description
As a logged-in user, I want to browse upcoming events and search for the ones I am interested in, so that I can quickly find an event to attend.

## Acceptance Criteria
* The Events page lists upcoming events, each showing its title, city, date and price.
* Typing a keyword in the search box shows only events whose title or venue matches the keyword.
* Searching for a keyword with no matches shows an empty state instead of an error.
* The events API supports filtering by city and category; every returned event matches the filter.
* The events API returns results in pages, and the number of events returned never exceeds the requested page size.
