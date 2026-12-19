-- deal_notes_cards: compute note_private(no) once per Deal Note (19 Dec 2026, Preeti Sinha's "yes").
-- The lateral subqueries were pulled up into the main query, so note_private(no) and the held-names array ran once for
-- every column that used them: about 0.7 s a note, and a request for eleven notes ran past the visitors' time limit
-- (error 57014). OFFSET 0 keeps each lateral subquery as one step, evaluated once per row. Same columns, same text,
-- same rules for who sees what (security_invoker stays on; grants are kept by CREATE OR REPLACE).
CREATE OR REPLACE VIEW public.deal_notes_cards WITH (security_invoker = on) AS
 SELECT n.no,
    n.kind,
    n.slug,
    n.title,
    n.kicker,
    n.published_on,
    n.nation,
    n.standards,
    public.scrub_text(n.standfirst, h.names) AS standfirst,
    public.scrub_text(n.figure, h.names) AS figure,
    public.scrub_text(n.caption, h.names) AS caption,
    public.scrub_pairs(n.terms, h.names) AS terms,
    n.unstated,
    p.j ->> 'view'::text AS view,
    n.wire_id,
    public.scrub_text(n.challenge, h.names) AS challenge,
    p.j ->> 'advises'::text AS advises,
        CASE
            WHEN jsonb_typeof(n.body) = 'array'::text AND cardinality(h.names) > 0 THEN ( SELECT jsonb_agg(
                    CASE
                        WHEN jsonb_typeof(e.x) = 'string'::text THEN to_jsonb(public.scrub_text(e.x #>> '{}'::text[], h.names))
                        ELSE e.x
                    END ORDER BY e.o) AS jsonb_agg
               FROM jsonb_array_elements(n.body) WITH ORDINALITY e(x, o))
            ELSE n.body
        END AS body,
    public.scrub_pairs(n.figures, h.names) AS figures,
    public.scrub_text(n.kick, h.names) AS kick,
    p.j -> 'sources'::text AS sources,
    (p.j ->> 'held_count'::text)::integer AS sources_held,
    h.names AS held,
    COALESCE((p.j ->> 'locked'::text)::boolean, false) AS view_locked
   FROM public.deal_notes n
     CROSS JOIN LATERAL ( SELECT public.note_private(n.no) AS j OFFSET 0) p
     CROSS JOIN LATERAL ( SELECT ARRAY( SELECT jsonb_array_elements_text(COALESCE(p.j -> 'held'::text, '[]'::jsonb)) AS jsonb_array_elements_text) AS names OFFSET 0) h;
