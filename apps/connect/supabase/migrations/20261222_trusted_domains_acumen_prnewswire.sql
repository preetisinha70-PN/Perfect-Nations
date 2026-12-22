-- 22 December 2026, Preeti Sinha, President and CEO: "Add both to trusted" (Acumen and PR Newswire).
insert into public.trusted_domains (domain) values ('acumen.org'), ('prnewswire.com') on conflict (domain) do nothing;
