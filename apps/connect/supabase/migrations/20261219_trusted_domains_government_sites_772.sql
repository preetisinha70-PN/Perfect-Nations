-- 19 Dec 2026: Preeti Sinha, President and CEO: "Add the govt sites to trusted sources list" (decision 3 in #772).
-- Government sites cited by the Data Rooms of Lithuania, Luxembourg, Madagascar and Malawi whose addresses carry
-- no gov, gob or gouv label. The same eleven domains are added to data/trusted-sources.json (v1.2).
-- State companies (ignitisgrupe.lt, egenco.mw, omnis.mg), KN Energies (knenergies.lt) and irena.org are not added.
insert into public.trusted_domains (domain, added_on)
select v.domain, date '2026-12-19'
from (values ('lrv.lt'), ('lb.lt'), ('gouvernement.lu'), ('public.lu'), ('bcl.lu'), ('ilr.lu'),
             ('instat.mg'), ('ore.mg'), ('apmf.mg'), ('nsomalawi.mw'), ('npc.mw')) as v(domain)
where not exists (select 1 from public.trusted_domains t where t.domain = v.domain);
