## Purpose

Provides the public catalog of published courses so visitors and students can discover, browse, and inspect a course's structure before enrolling.

## ADDED Requirements

### Requirement: List published courses
The system SHALL list courses whose status is `published` to any visitor, regardless of authentication state.

#### Scenario: Anonymous visitor lists courses
- **WHEN** an unauthenticated visitor requests the course catalog
- **THEN** the system returns courses with status `published` only

### Requirement: Draft courses hidden from catalog
Courses with status `draft` SHALL NOT appear in the public catalog or be retrievable by users other than the owning instructor or an admin.

#### Scenario: Draft course excluded from listing
- **WHEN** a student or anonymous visitor requests the catalog
- **THEN** no course with status `draft` is included in the results

#### Scenario: Draft course blocked from direct access
- **WHEN** a student or anonymous visitor requests the detail page of a course with status `draft`
- **THEN** the system denies access

### Requirement: View published course detail
The system SHALL show, for any published course, its title, description, instructor, ordered section and lesson titles, and aggregate review rating, to any visitor.

#### Scenario: Visitor inspects course structure
- **WHEN** a visitor opens the detail page of a published course
- **THEN** the system displays the ordered sections and lesson titles without granting access to lesson video content
