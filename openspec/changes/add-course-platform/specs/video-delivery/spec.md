## Purpose

Stores lesson video content in a private bucket and delivers it only to users authorized to view it, via short-lived signed URLs.

## ADDED Requirements

### Requirement: Video stored in private bucket
Lesson video files SHALL be stored in a private storage bucket that is not readable by direct URL or unauthenticated request.

#### Scenario: Anonymous direct access denied
- **WHEN** an unauthenticated request attempts to read a lesson video object directly from storage
- **THEN** the request is denied

### Requirement: Signed URL access restricted to authorized users
The system SHALL issue a signed URL for a lesson's video only to: the instructor who owns the course, or a student with an active enrollment in the course containing the lesson.

#### Scenario: Enrolled student requests video
- **WHEN** a student with an active enrollment in the course requests the video for one of its lessons
- **THEN** the system returns a signed URL granting temporary access to that video

#### Scenario: Non-enrolled student denied
- **WHEN** a student without an enrollment in the course requests the video for one of its lessons
- **THEN** the system denies the request and does not return a signed URL

#### Scenario: Owning instructor requests video
- **WHEN** the instructor who owns the course requests the video for one of its lessons
- **THEN** the system returns a signed URL granting temporary access to that video

### Requirement: Signed URL short-lived
Signed URLs issued for lesson video SHALL expire no later than 1 hour after issuance.

#### Scenario: Expired signed URL rejected
- **WHEN** a signed URL is used more than 1 hour after it was issued
- **THEN** storage rejects the request
