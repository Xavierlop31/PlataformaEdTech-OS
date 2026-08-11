## Purpose

Gives an admin the ability to moderate the platform by unpublishing or removing courses and reviews that violate platform standards, regardless of who owns them.

## ADDED Requirements

### Requirement: Admin can unpublish or delete any course
An admin SHALL be able to change the status of, or delete, any course regardless of ownership.

#### Scenario: Admin unpublishes a course
- **WHEN** an admin sets any course's status to `draft`
- **THEN** the course is removed from the public catalog

#### Scenario: Admin deletes a course
- **WHEN** an admin deletes a course
- **THEN** the course and its sections and lessons are no longer accessible to any user

### Requirement: Admin can delete any review
An admin SHALL be able to delete any review regardless of which student authored it.

#### Scenario: Admin removes a review
- **WHEN** an admin deletes a review authored by any student
- **THEN** the review is no longer visible to any user

### Requirement: Moderation restricted to admin role
Only a user with role `admin` SHALL be able to unpublish, delete, or otherwise moderate a course or review they do not own.

#### Scenario: Non-admin blocked from moderating others' content
- **WHEN** a non-admin user attempts to delete or unpublish a course or review they do not own
- **THEN** the system rejects the operation
