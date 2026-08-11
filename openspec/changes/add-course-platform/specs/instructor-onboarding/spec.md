## Purpose

Lets a user request the instructor role and lets an admin approve or reject that request, promoting the user's role on approval.

## ADDED Requirements

### Requirement: User requests instructor role
An authenticated user with role `student` SHALL be able to submit a request to become an instructor. A user SHALL NOT have more than one `pending` request open at a time.

#### Scenario: User submits instructor request
- **WHEN** an authenticated user with role `student` submits an instructor request
- **THEN** the system creates a request record with status `pending`

#### Scenario: Duplicate pending request blocked
- **WHEN** a user with an existing `pending` request submits another instructor request
- **THEN** the system rejects the new request

### Requirement: Admin reviews pending requests
An admin SHALL be able to list all `pending` instructor requests. A non-admin user SHALL NOT be able to list other users' requests.

#### Scenario: Admin lists pending requests
- **WHEN** an admin requests the list of pending instructor requests
- **THEN** the system returns all requests with status `pending`

#### Scenario: Student blocked from viewing others' requests
- **WHEN** a non-admin user attempts to list instructor requests other than their own
- **THEN** the system denies access

### Requirement: Admin approves or rejects request
An admin SHALL be able to set a `pending` request's status to `approved` or `rejected`. Approving a request SHALL promote the requesting user's role to `instructor`.

#### Scenario: Admin approves request
- **WHEN** an admin sets a pending instructor request to `approved`
- **THEN** the system updates the requesting user's role to `instructor`

#### Scenario: Admin rejects request
- **WHEN** an admin sets a pending instructor request to `rejected`
- **THEN** the requesting user's role remains `student`

#### Scenario: Non-admin blocked from deciding requests
- **WHEN** a non-admin user attempts to set the status of any instructor request
- **THEN** the system rejects the operation
