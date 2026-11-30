-- FR-C07: record who changed a company's verification status and when, set by the server.
begin;
alter table gethired_private.companies
  add column if not exists verified_by uuid references gethired_private.accounts(id),
  add column if not exists verified_at timestamptz;
insert into gethired_private.schema_versions(version) values ('202611300001')
  on conflict (version) do nothing;
commit;
