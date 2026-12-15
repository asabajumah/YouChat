-- YouChat initial Supabase schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create type public.app_role as enum ('user','admin');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique, full_name text not null default '', bio text default '', avatar_url text, cover_url text,
 is_verified boolean not null default false, role public.app_role not null default 'user', created_at timestamptz not null default now()
);
create table public.posts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade,
 body text not null default '', image_url text, visibility text not null default 'public' check (visibility in ('public','friends','private')),
 likes_count integer not null default 0, created_at timestamptz not null default now()
);
create table public.comments (id uuid primary key default gen_random_uuid(),post_id uuid not null references public.posts(id) on delete cascade,user_id uuid not null references public.profiles(id) on delete cascade,body text not null,created_at timestamptz not null default now());
create table public.post_likes (post_id uuid references public.posts(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,created_at timestamptz default now(),primary key(post_id,user_id));
create table public.stories (id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,media_url text,body text default '',expires_at timestamptz not null default now()+interval '24 hours',created_at timestamptz default now());
create table public.friendships (id uuid primary key default gen_random_uuid(),requester_id uuid not null references public.profiles(id) on delete cascade,addressee_id uuid not null references public.profiles(id) on delete cascade,status text not null default 'pending' check(status in ('pending','accepted','declined','blocked')),created_at timestamptz default now(),unique(requester_id,addressee_id));
create table public.groups (id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id) on delete cascade,name text not null,description text default '',is_private boolean default false,created_at timestamptz default now());
create table public.group_members (group_id uuid references public.groups(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,role text default 'member',joined_at timestamptz default now(),primary key(group_id,user_id));
create table public.pages (id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.profiles(id) on delete cascade,name text not null,description text default '',created_at timestamptz default now());
create table public.page_followers (page_id uuid references public.pages(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,created_at timestamptz default now(),primary key(page_id,user_id));
create table public.conversations (id uuid primary key default gen_random_uuid(),is_group boolean default false,title text,created_at timestamptz default now());
create table public.conversation_members (conversation_id uuid references public.conversations(id) on delete cascade,user_id uuid references public.profiles(id) on delete cascade,joined_at timestamptz default now(),primary key(conversation_id,user_id));
create table public.messages (id uuid primary key default gen_random_uuid(),conversation_id uuid not null references public.conversations(id) on delete cascade,sender_id uuid not null references public.profiles(id) on delete cascade,body text not null default '',media_url text,created_at timestamptz default now(),read_at timestamptz);
create table public.notifications (id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,actor_id uuid references public.profiles(id) on delete set null,kind text not null,entity_id uuid,body text default '',read_at timestamptz,created_at timestamptz default now());
create table public.verification_requests (id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id) on delete cascade,reason text not null,links text default '',status text not null default 'pending' check(status in ('pending','approved','rejected')),reviewed_by uuid references public.profiles(id),reviewed_at timestamptz,review_note text,created_at timestamptz default now());
create table public.reports (id uuid primary key default gen_random_uuid(),reporter_id uuid not null references public.profiles(id) on delete cascade,target_type text not null,target_id uuid not null,reason text not null,status text default 'open',created_at timestamptz default now());
-- New auth users receive a profile automatically.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into public.profiles(id,full_name,username) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),lower(regexp_replace(coalesce(split_part(new.email,'@',1),'member'),'[^a-zA-Z0-9_]','','g'))||'_'||substr(new.id::text,1,6)) on conflict(id) do nothing; return new; end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;
-- RLS
alter table public.profiles enable row level security; alter table public.posts enable row level security; alter table public.comments enable row level security; alter table public.post_likes enable row level security; alter table public.stories enable row level security; alter table public.friendships enable row level security; alter table public.groups enable row level security; alter table public.group_members enable row level security; alter table public.pages enable row level security; alter table public.page_followers enable row level security; alter table public.conversations enable row level security; alter table public.conversation_members enable row level security; alter table public.messages enable row level security; alter table public.notifications enable row level security; alter table public.verification_requests enable row level security; alter table public.reports enable row level security;
create policy "Profiles visible to signed-in users" on public.profiles for select to authenticated using(true);
create policy "Users update own profile" on public.profiles for update to authenticated using(id=auth.uid() or public.is_admin()) with check(id=auth.uid() or public.is_admin());
create policy "Users insert own profile" on public.profiles for insert to authenticated with check(id=auth.uid());
create policy "Public posts readable" on public.posts for select to authenticated using(visibility='public' or user_id=auth.uid() or public.is_admin());
create policy "Create own posts" on public.posts for insert to authenticated with check(user_id=auth.uid());
create policy "Edit own posts or admin" on public.posts for update to authenticated using(user_id=auth.uid() or public.is_admin()) with check(user_id=auth.uid() or public.is_admin());
create policy "Delete own posts or admin" on public.posts for delete to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "Comments visible to signed-in" on public.comments for select to authenticated using(true);
create policy "Create own comments" on public.comments for insert to authenticated with check(user_id=auth.uid());
create policy "Manage own comments" on public.comments for delete to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "Likes visible" on public.post_likes for select to authenticated using(true);
create policy "Like as self" on public.post_likes for insert to authenticated with check(user_id=auth.uid());
create policy "Unlike as self" on public.post_likes for delete to authenticated using(user_id=auth.uid());
create policy "Stories visible" on public.stories for select to authenticated using(expires_at>now());
create policy "Create own story" on public.stories for insert to authenticated with check(user_id=auth.uid());
create policy "Own story management" on public.stories for delete to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "Friendships participants" on public.friendships for select to authenticated using(requester_id=auth.uid() or addressee_id=auth.uid() or public.is_admin());
create policy "Send friend request" on public.friendships for insert to authenticated with check(requester_id=auth.uid());
create policy "Respond to friend request" on public.friendships for update to authenticated using(addressee_id=auth.uid() or public.is_admin()) with check(addressee_id=auth.uid() or public.is_admin());
create policy "Groups readable" on public.groups for select to authenticated using(not is_private or owner_id=auth.uid() or exists(select 1 from public.group_members gm where gm.group_id=id and gm.user_id=auth.uid()) or public.is_admin());
create policy "Create groups" on public.groups for insert to authenticated with check(owner_id=auth.uid());
create policy "Group owner admin manage" on public.groups for all to authenticated using(owner_id=auth.uid() or public.is_admin()) with check(owner_id=auth.uid() or public.is_admin());
create policy "Group membership visible" on public.group_members for select to authenticated using(true);
create policy "Join group as self" on public.group_members for insert to authenticated with check(user_id=auth.uid());
create policy "Leave group" on public.group_members for delete to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "Pages readable" on public.pages for select to authenticated using(true);
create policy "Create pages" on public.pages for insert to authenticated with check(owner_id=auth.uid());
create policy "Page owner manage" on public.pages for all to authenticated using(owner_id=auth.uid() or public.is_admin()) with check(owner_id=auth.uid() or public.is_admin());
create policy "Followers visible" on public.page_followers for select to authenticated using(true);
create policy "Follow as self" on public.page_followers for insert to authenticated with check(user_id=auth.uid());
create policy "Unfollow as self" on public.page_followers for delete to authenticated using(user_id=auth.uid());
create policy "Conversation members see conversations" on public.conversations for select to authenticated using(exists(select 1 from public.conversation_members cm where cm.conversation_id=id and cm.user_id=auth.uid()) or public.is_admin());
create policy "Create conversations" on public.conversations for insert to authenticated with check(true);
create policy "Conversation membership visible to members" on public.conversation_members for select to authenticated using(user_id=auth.uid() or exists(select 1 from public.conversation_members cm where cm.conversation_id=conversation_id and cm.user_id=auth.uid()) or public.is_admin());
create policy "Join own conversation" on public.conversation_members for insert to authenticated with check(user_id=auth.uid());
create policy "Messages visible to conversation members" on public.messages for select to authenticated using(exists(select 1 from public.conversation_members cm where cm.conversation_id=conversation_id and cm.user_id=auth.uid()) or public.is_admin());
create policy "Send message as member" on public.messages for insert to authenticated with check(sender_id=auth.uid() and exists(select 1 from public.conversation_members cm where cm.conversation_id=conversation_id and cm.user_id=auth.uid()));
create policy "Update own message" on public.messages for update to authenticated using(sender_id=auth.uid() or public.is_admin()) with check(sender_id=auth.uid() or public.is_admin());
create policy "Own notifications" on public.notifications for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "Update own notifications" on public.notifications for update to authenticated using(user_id=auth.uid() or public.is_admin()) with check(user_id=auth.uid() or public.is_admin());
create policy "Submit verification request" on public.verification_requests for insert to authenticated with check(user_id=auth.uid());
create policy "See own verification requests or admin" on public.verification_requests for select to authenticated using(user_id=auth.uid() or public.is_admin());
create policy "Admin review verification" on public.verification_requests for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "Report content" on public.reports for insert to authenticated with check(reporter_id=auth.uid());
create policy "Reporter and admin view reports" on public.reports for select to authenticated using(reporter_id=auth.uid() or public.is_admin());
create policy "Admin update reports" on public.reports for update to authenticated using(public.is_admin()) with check(public.is_admin());
-- IMPORTANT: promote your own account to admin manually in SQL Editor after registering:
-- update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_EMAIL');
