-- Self-service signup, password recovery and email invitations are retired. Admins now
-- set student passwords directly. Onboarding tables are left in place (no data loss);
-- nothing writes to them any more and prune_onboarding keeps clearing old rows.
begin;

-- Finds the Supabase Auth identity for a student account by its school email.
create function gethired_private.student_auth_user(p_account uuid)
returns uuid language sql security definer set search_path = '' as $$
  select u.id from gethired_private.accounts a join auth.users u on lower(u.email) = lower(a.email)
  where a.id = p_account and a.role = 'student' and u.email_confirmed_at is not null
    and (a.auth_user_id is null or a.auth_user_id = u.id);
$$;

-- Links a pending student to the Auth identity the admin just created, then activates it.
-- The identity must already exist with the same confirmed email; metadata is never trusted.
create function gethired_private.activate_student_identity(p_account uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare a gethired_private.accounts; identity uuid;
begin
  select * into a from gethired_private.accounts where id = p_account for update;
  if not found or a.role <> 'student' or a.status <> 'pending' then raise exception 'Account unavailable'; end if;
  identity := gethired_private.student_auth_user(p_account);
  if identity is null then raise exception 'Missing identity'; end if;
  update gethired_private.accounts set auth_user_id = identity, status = 'active', credentials_blocked = false where id = a.id;
end;
$$;

revoke all on function gethired_private.student_auth_user(uuid), gethired_private.activate_student_identity(uuid)
  from public, anon, authenticated;
grant execute on function gethired_private.student_auth_user(uuid), gethired_private.activate_student_identity(uuid)
  to gethired_runtime;
revoke execute on function gethired_private.bind_verified_student(uuid), gethired_private.finish_account_setup(uuid),
  gethired_private.setup_provider_snapshot(uuid) from gethired_runtime;

insert into gethired_private.schema_versions(version) values ('202611300002')
  on conflict (version) do nothing;
commit;
