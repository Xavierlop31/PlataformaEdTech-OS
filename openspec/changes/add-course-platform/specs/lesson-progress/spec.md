## Purpose

Tracks which lessons an enrolled student has completed so they can resume learning and see their progress per course.

## ADDED Requirements

### Requirement: Student marks lesson complete
An enrolled student SHALL be able to mark a lesson within a course they are enrolled in as completed. A student SHALL NOT be able to record progress for a course they are not enrolled in.

#### Scenario: Enrolled student completes a lesson
- **WHEN** a student with an active enrollment in the course marks one of its lessons as completed
- **THEN** the system records completion with a timestamp for that student and lesson

#### Scenario: Non-enrolled student blocked
- **WHEN** a student without an enrollment in the course attempts to mark one of its lessons as completed
- **THEN** the system rejects the operation

### Requirement: Student views own progress only
A student SHALL be able to view their own completion state per lesson for a course they are enrolled in. Another student's progress records SHALL NOT be readable by them.

#### Scenario: Student checks own progress
- **WHEN** a student requests their progress for a course they are enrolled in
- **THEN** the system returns the set of lessons they have completed

#### Scenario: Student blocked from others' progress
- **WHEN** a student attempts to read another student's lesson progress
- **THEN** the system denies access

### Requirement: Instructor views progress for own course
An instructor SHALL be able to view progress records of students enrolled in a course they own.

#### Scenario: Instructor reviews student progress
- **WHEN** an instructor requests progress data for students enrolled in a course they own
- **THEN** the system returns the completion records for that course's enrolled students
