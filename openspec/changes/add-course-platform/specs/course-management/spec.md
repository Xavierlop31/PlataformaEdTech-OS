## Purpose

Lets an instructor create and manage their own courses, sections, and lessons, including publish state, restricted to the owning instructor.

## ADDED Requirements

### Requirement: Instructor creates course
An authenticated user with role `instructor` SHALL be able to create a new course owned by themselves, starting in status `draft`.

#### Scenario: Instructor creates a course
- **WHEN** an authenticated instructor submits a new course with title and description
- **THEN** the system creates the course with `instructor_id` set to the creator and `status` set to `draft`

#### Scenario: Non-instructor cannot create course
- **WHEN** an authenticated user without role `instructor` attempts to create a course
- **THEN** the system rejects the operation

### Requirement: Instructor manages own course only
An instructor SHALL be able to update or delete only courses, sections, and lessons where `instructor_id` matches their own user id. Attempts to modify another instructor's course SHALL be rejected regardless of which application code path is used.

#### Scenario: Instructor edits own course
- **WHEN** an instructor updates the title of a course they own
- **THEN** the update succeeds

#### Scenario: Instructor blocked from editing another's course
- **WHEN** an instructor attempts to update or delete a course, section, or lesson owned by a different instructor
- **THEN** the system rejects the operation at the database level

### Requirement: Course publish and unpublish
An instructor SHALL be able to change their own course's status between `draft` and `published`. Only a course with at least one section containing at least one lesson SHALL be publishable.

#### Scenario: Instructor publishes a ready course
- **WHEN** an instructor sets status to `published` on their own course that has at least one section with at least one lesson
- **THEN** the course becomes visible in the public catalog

#### Scenario: Instructor blocked from publishing an empty course
- **WHEN** an instructor attempts to publish a course with no sections or no lessons
- **THEN** the system rejects the status change

### Requirement: Sections and lessons are ordered
Sections within a course, and lessons within a section, SHALL each maintain an explicit order that the owning instructor can change.

#### Scenario: Instructor reorders lessons
- **WHEN** an instructor changes the order of lessons within a section they own
- **THEN** subsequent reads of that section return lessons in the new order
