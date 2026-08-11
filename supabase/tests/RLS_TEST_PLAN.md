# RLS test plan

Manual checklist covering every scenario in `openspec/changes/add-course-platform/specs/`.
Not automated: it needs a real Supabase project (deferred — see chat), because
exercising RLS meaningfully means running these as the actual Postgres roles
`anon`/`authenticated` with different JWTs, which requires real `auth.users`
rows. Once a project is linked, either:

- run these by hand against the app with a few real test accounts (fastest to
  set up, matches how the app actually calls Supabase), or
- port each row below into a pgTAP suite (`supabase test db`) using
  `tests.create_supabase_user()` to create the fixtures, for a repeatable
  automated version.

Suggested fixtures: `student_a`, `student_b`, `instructor_a` (owns `course_1`,
published, with 1 section/1 lesson), `instructor_b` (owns `course_2`, draft),
`admin_a`. `student_a` is enrolled in `course_1`.

## course-catalog
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | anon | list courses | only `course_1` (published) appears, not `course_2` (draft) |
| 2 | anon | open `course_1` detail | sections/lessons visible, no video bytes |
| 3 | anon | open `course_2` detail (draft, direct id) | not found |
| 4 | student_a | open `course_2` detail | not found (not owner/admin) |
| 5 | instructor_b | open `course_2` detail | sections/lessons visible (owner) |
| 6 | admin_a | open `course_2` detail | visible (admin) |

## course-management
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | student_a | create course | rejected (not instructor) |
| 2 | instructor_a | create course | created, `status = draft` |
| 3 | instructor_b | update `course_1` (not theirs) | rejected |
| 4 | instructor_a | update own course title | succeeds |
| 5 | instructor_a | publish an empty draft course (no sections) | rejected by server action check |
| 6 | instructor_a | publish `course_1` (has section+lesson) | succeeds, now in catalog |
| 7 | instructor_a | reorder lessons in own section | new order persists |
| 8 | instructor_b | add a lesson to instructor_a's section | rejected |

## video-delivery
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | anon | fetch a lesson video object path directly from storage | denied |
| 2 | student_a (enrolled in course_1) | `getLessonVideoUrl` for a course_1 lesson | signed URL returned |
| 3 | student_b (not enrolled) | `getLessonVideoUrl` for the same lesson | no URL returned |
| 4 | instructor_a (owner) | `getLessonVideoUrl` for own lesson | signed URL returned |
| 5 | any | reuse a signed URL after 1 hour | storage rejects |

## enrollment
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | student_a | enroll in `course_1` (published) | enrollment created, `status = active` |
| 2 | student_a | enroll in `course_2` (draft) | rejected |
| 3 | student_a | enroll in `course_1` again | no duplicate row (upsert no-op) |
| 4 | student_b | list student_a's enrollments | denied |
| 5 | instructor_a | list enrollments for `course_1` | sees student_a |
| 6 | instructor_b | list enrollments for `course_1` (not theirs) | denied |

## lesson-progress
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | student_a (enrolled) | mark a `course_1` lesson complete | recorded with timestamp |
| 2 | student_b (not enrolled) | mark the same lesson complete | rejected |
| 3 | student_b | read student_a's progress | denied |
| 4 | instructor_a | read progress for `course_1` students | visible |

## reviews
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | student_a (enrolled) | submit a review for `course_1` | created |
| 2 | student_b (not enrolled) | submit a review for `course_1` | rejected |
| 3 | student_a | submit a second review for `course_1` | updates the existing row, no duplicate |
| 4 | anon | read `course_1` reviews | visible |
| 5 | student_b | delete student_a's review | rejected |
| 6 | student_a | delete own review | succeeds |
| 7 | admin_a | delete any review | succeeds |

## instructor-onboarding
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | student_b | request instructor role | request created, `status = pending` |
| 2 | student_b | request again while pending | rejected (unique partial index) |
| 3 | student_a | list student_b's requests | denied |
| 4 | admin_a | list pending requests | sees student_b's request |
| 5 | admin_a | approve it | request `approved`, student_b's `profiles.role` becomes `instructor` |
| 6 | student_b | try to set own `role` to `admin` directly | rejected by `profiles_protect_role` trigger |

## admin-moderation
| # | As | Action | Expect |
|---|----|--------|--------|
| 1 | admin_a | unpublish `course_1` | removed from public catalog |
| 2 | admin_a | delete a review not their own | succeeds |
| 3 | instructor_a | unpublish instructor_b's course | rejected |
| 4 | instructor_a | delete another student's review | rejected |
