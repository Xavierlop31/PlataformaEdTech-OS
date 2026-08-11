## Purpose

Lets a student enroll for free in a published course and lets students and instructors see the enrollments relevant to them.

## ADDED Requirements

### Requirement: Student enrolls in published course
An authenticated user SHALL be able to enroll themselves, at no cost, in any course with status `published`. Enrollment SHALL NOT be possible for a course with status `draft`.

#### Scenario: Student enrolls successfully
- **WHEN** an authenticated user requests enrollment in a published course
- **THEN** the system creates an enrollment record linking the user and course with status `active`

#### Scenario: Enrollment blocked on draft course
- **WHEN** a user requests enrollment in a course with status `draft`
- **THEN** the system rejects the enrollment

### Requirement: Duplicate enrollment prevented
A student SHALL NOT be able to create more than one active enrollment for the same course.

#### Scenario: Repeated enrollment attempt
- **WHEN** a student who is already enrolled in a course requests enrollment again
- **THEN** the system does not create a duplicate enrollment record

### Requirement: Enrollment visibility scoped to owner
A student SHALL be able to list only their own enrollments. An instructor SHALL be able to list enrollments only for courses they own.

#### Scenario: Student lists own enrollments
- **WHEN** a student requests their list of enrollments
- **THEN** the system returns only enrollments where they are the student

#### Scenario: Student blocked from others' enrollments
- **WHEN** a student attempts to read another student's enrollment records
- **THEN** the system denies access

#### Scenario: Instructor views enrollments for owned course
- **WHEN** an instructor requests the list of students enrolled in a course they own
- **THEN** the system returns those enrollments
