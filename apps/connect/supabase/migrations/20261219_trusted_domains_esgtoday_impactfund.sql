-- 19 Dec 2026: Preeti Sinha, President and CEO: "I would like to add esg today as a source".
-- ESG Today (esgtoday.com) becomes a trusted source: named and linked on the site, in the newsletter and in the app.
-- impactfund.dk is the own site of Impact Fund Denmark (formerly IFU, ifu.dk, already trusted).
insert into public.trusted_domains (domain, added_on)
select v.domain, date '2026-12-19'
from (values ('esgtoday.com'), ('impactfund.dk')) as v(domain)
where not exists (select 1 from public.trusted_domains t where t.domain = v.domain);
