-- Prepares companies for the Industry Partners import: research data often lacks
-- type, location, contact details or specializations, and verification is graded.
begin;
alter table gethired_private.companies
  drop constraint if exists companies_type_check,
  drop constraint if exists companies_location_check,
  drop constraint if exists companies_specializations_check,
  add constraint companies_type_check check (length(type) <= 120),
  add constraint companies_location_check check (length(location) <= 500),
  add constraint companies_specializations_check check (cardinality(specializations) <= 100);
alter table gethired_private.companies alter column verified drop default;
alter table gethired_private.companies alter column verified drop not null;
alter table gethired_private.companies
  alter column verified type text using case when verified then 'yes' else 'no' end;
alter table gethired_private.companies
  add constraint companies_verified_check check (verified is null or verified in ('yes','partial','no'));
insert into gethired_private.schema_versions(version) values ('202611290001')
  on conflict (version) do nothing;
commit;
