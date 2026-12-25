-- Two Spanish headlines kept the English word "billion" (24 Dec 2026, found while checking 20261224_42).
update public.deal_text set title='EPM avanza hacia 2027 con US$1 mil millones en deuda: ¿qué hay detrás?', updated_at=now() where lang='es' and wire_id='106a4d75b5cdd1001f721101aa53f6de' and title like '%billion%';
update public.deal_text set title='Colombia logra una emisión récord de deuda externa por US$5,2 mil millones', updated_at=now() where lang='es' and wire_id='3bd09eb9a83cded39c85f5c925984849' and title like '%billion%';
