-- 19 Dec 2026: Preeti Sinha, President and CEO: "Add the state agencies" (after decision 3 in #772 and #783).
-- The state companies and agencies cited by the Data Rooms of Lithuania, Madagascar and Malawi.
-- The same four domains are added to data/trusted-sources.json (v1.3). irena.org is not added.
insert into public.trusted_domains (domain, added_on)
select v.domain, date '2026-12-19'
from (values ('ignitisgrupe.lt'), ('knenergies.lt'), ('egenco.mw'), ('omnis.mg')) as v(domain)
where not exists (select 1 from public.trusted_domains t where t.domain = v.domain);
