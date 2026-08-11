-- Aggregate rating per course, used by the catalog/detail pages
-- (course-catalog spec: "aggregate review rating").
-- security_invoker means the view runs with the querying role's own
-- permissions, so it only aggregates reviews that role's RLS policies
-- already let it see (public reviews of published courses, or their own).
create view course_ratings
with (security_invoker = true) as
select
  course_id,
  avg(rating)::numeric(3, 2) as average_rating,
  count(*) as review_count
from reviews
group by course_id;

grant select on course_ratings to anon, authenticated;
