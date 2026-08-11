## Purpose

Lets a student who is enrolled in a course rate and review it, and lets anyone viewing a published course read its reviews.

## ADDED Requirements

### Requirement: Enrolled student submits review
A student with an active enrollment in a course SHALL be able to submit one review, consisting of a rating and text, for that course. A student without an enrollment SHALL NOT be able to submit a review for it.

#### Scenario: Enrolled student reviews a course
- **WHEN** a student with an active enrollment in a course submits a rating and review text
- **THEN** the system stores the review linked to that student and course

#### Scenario: Non-enrolled student blocked from reviewing
- **WHEN** a student without an enrollment in a course attempts to submit a review for it
- **THEN** the system rejects the operation

### Requirement: One review per student per course
A student SHALL have at most one review per course. Submitting again for a course they already reviewed SHALL update their existing review rather than create a second one.

#### Scenario: Student edits their review
- **WHEN** a student who already reviewed a course submits a new rating and text for the same course
- **THEN** the system updates their existing review instead of creating a new record

### Requirement: Reviews publicly readable on published courses
Any visitor SHALL be able to read all reviews of a course with status `published`. Reviews of a `draft` course SHALL be readable only by its owning instructor or an admin.

#### Scenario: Visitor reads reviews
- **WHEN** a visitor opens a published course's detail page
- **THEN** the system displays its reviews and aggregate rating

### Requirement: Student edits or deletes only their own review
A student SHALL be able to update or delete only the review they authored.

#### Scenario: Student deletes own review
- **WHEN** a student deletes a review they authored
- **THEN** the review is removed

#### Scenario: Student blocked from editing another's review
- **WHEN** a student attempts to update or delete a review authored by a different student
- **THEN** the system rejects the operation
