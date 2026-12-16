// The language of the deals: English, French or Spanish, chosen on the Deals tab and kept on the phone.
// Deal headlines and term sheets come translated from public.deal_text; the words of the app come from DICT below.
import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Lang = 'en' | 'fr' | 'es';
export const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
];
const KEY = 'pn-deal-lang';
const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setL] = useState<Lang>('en');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => { if (v === 'fr' || v === 'es' || v === 'en') setL(v); }).catch(() => {});
  }, []);
  const setLang = (l: Lang) => { setL(l); AsyncStorage.setItem(KEY, l).catch(() => {}); };
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);

// t('Open the {x} blueprint', { x: 'Egypt' })
export function useT() {
  const { lang } = useLang();
  return (s: string, vars?: Record<string, string | number>) => {
    let out = lang === 'en' ? s : DICT[s]?.[lang] ?? s;
    if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
    return out;
  };
}
export const locale = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : lang === 'es' ? 'es-ES' : 'en-GB');

const DICT: Record<string, { fr: string; es: string }> = {
  // The BASE standards and the regions
  Food: { fr: 'Alimentation', es: 'Alimentación' },
  Water: { fr: 'Eau', es: 'Agua' },
  Shelter: { fr: 'Logement', es: 'Vivienda' },
  Energy: { fr: 'Énergie', es: 'Energía' },
  Education: { fr: 'Éducation', es: 'Educación' },
  Health: { fr: 'Santé', es: 'Salud' },
  Livelihood: { fr: 'Moyens de subsistance', es: 'Medios de vida' },
  Livelihoods: { fr: 'Moyens de subsistance', es: 'Medios de vida' },
  Africa: { fr: 'Afrique', es: 'África' },
  Americas: { fr: 'Amériques', es: 'Américas' },
  'Asia-Pacific': { fr: 'Asie-Pacifique', es: 'Asia-Pacífico' },
  Europe: { fr: 'Europe', es: 'Europa' },
  'Middle East': { fr: 'Moyen-Orient', es: 'Oriente Medio' },
  // Deal cards
  Like: { fr: 'J’aime', es: 'Me gusta' },
  'Full deal': { fr: 'Le dossier', es: 'La operación' },
  Source: { fr: 'Source', es: 'Fuente' },
  'Public capital': { fr: 'Capitaux publics', es: 'Capital público' },
  'Private capital': { fr: 'Capitaux privés', es: 'Capital privado' },
  'Nation-led': { fr: 'Menée par l’État', es: 'Liderada por el Estado' },
  'Found by meaning': { fr: 'Trouvée par le sens', es: 'Encontrada por el sentido' },
  Translated: { fr: 'Traduit', es: 'Traducido' },
  'Deal · {n} talking': { fr: 'Dossier · {n} en discussion', es: 'Operación · {n} conversando' },
  // The Deals tab
  'The deal flow of development finance': { fr: 'Le flux des financements du développement', es: 'El flujo de la financiación del desarrollo' },
  'Every new deal for the nations, and the people who make them.': { fr: 'Chaque nouvelle opération pour les nations, et les personnes qui les réalisent.', es: 'Cada nueva operación para las naciones, y las personas que las hacen posibles.' },
  'Follow nations, talk in each deal room, connect with the people behind the deals.': { fr: 'Suivez les nations, échangez dans chaque salle de transaction, rencontrez les personnes derrière les opérations.', es: 'Siga a las naciones, converse en cada sala de operaciones y conecte con las personas detrás de cada operación.' },
  'Join Perfect Nations': { fr: 'Rejoindre Perfect Nations', es: 'Unirse a Perfect Nations' },
  'Deals in': { fr: 'Opérations en', es: 'Operaciones en' },
  'No deals match yet': { fr: 'Aucune opération ne correspond pour l’instant', es: 'Todavía no hay operaciones que coincidan' },
  'Try fewer words or fewer topics, or save this as a topic to hear when a deal arrives.': { fr: 'Essayez moins de mots ou moins de thèmes, ou enregistrez ce thème pour être prévenu de la prochaine opération.', es: 'Pruebe con menos palabras o menos temas, o guarde este tema para recibir un aviso cuando llegue una operación.' },
  'No deals yet': { fr: 'Pas encore d’opérations', es: 'Todavía no hay operaciones' },
  // Search
  'Search deals: a nation, an instrument, an idea': { fr: 'Chercher une opération : une nation, un instrument, une idée', es: 'Buscar operaciones: una nación, un instrumento, una idea' },
  'YOUR TOPICS': { fr: 'VOS THÈMES', es: 'SUS TEMAS' },
  'All deals': { fr: 'Toutes les opérations', es: 'Todas las operaciones' },
  'More topics': { fr: 'Plus de thèmes', es: 'Más temas' },
  'More topics · {n}': { fr: 'Plus de thèmes · {n}', es: 'Más temas · {n}' },
  'Searching…': { fr: 'Recherche…', es: 'Buscando…' },
  '{n} deals': { fr: '{n} opérations', es: '{n} operaciones' },
  '1 deal': { fr: '1 opération', es: '1 operación' },
  ' · by words and meaning': { fr: ' · par les mots et le sens', es: ' · por palabras y sentido' },
  ' · adding deals found by meaning…': { fr: ' · ajout des opérations trouvées par le sens…', es: ' · añadiendo operaciones encontradas por el sentido…' },
  ' · by words': { fr: ' · par les mots', es: ' · por palabras' },
  'Save topic': { fr: 'Enregistrer', es: 'Guardar tema' },
  'Combine topics': { fr: 'Combiner des thèmes', es: 'Combinar temas' },
  'BASE standards': { fr: 'Normes BASE', es: 'Estándares BASE' },
  Region: { fr: 'Région', es: 'Región' },
  Instrument: { fr: 'Instrument', es: 'Instrumento' },
  Capital: { fr: 'Capitaux', es: 'Capital' },
  Clear: { fr: 'Effacer', es: 'Borrar' },
  'Show deals': { fr: 'Voir les opérations', es: 'Ver operaciones' },
  // The deal page
  'The deal': { fr: 'L’opération', es: 'La operación' },
  'The term sheet': { fr: 'La fiche de l’opération', es: 'La ficha de la operación' },
  'Not stated in the sources': { fr: 'Non précisé par les sources', es: 'No indicado en las fuentes' },
  'What Perfect Nations advises': { fr: 'Ce que conseille Perfect Nations', es: 'Lo que aconseja Perfect Nations' },
  'The Perfect Nations view': { fr: 'L’avis de Perfect Nations', es: 'La opinión de Perfect Nations' },
  Sources: { fr: 'Sources', es: 'Fuentes' },
  'The challenge': { fr: 'Le défi', es: 'El reto' },
  'About this deal': { fr: 'À propos de cette opération', es: 'Sobre esta operación' },
  'Perfect Nations has not published a term sheet for this deal. The facts below come from the wire, and the full report is at the source.': { fr: 'Perfect Nations n’a pas publié de fiche pour cette opération. Les faits ci-dessous viennent du fil d’actualité, et l’article complet est à la source.', es: 'Perfect Nations no ha publicado una ficha para esta operación. Los datos de abajo vienen del cable, y la noticia completa está en la fuente.' },
  'The facts': { fr: 'Les faits', es: 'Los datos' },
  'BASE standard': { fr: 'Norme BASE', es: 'Estándar BASE' },
  'Announced by': { fr: 'Annoncée par', es: 'Anunciada por' },
  Where: { fr: 'Où', es: 'Dónde' },
  Nations: { fr: 'Nations', es: 'Naciones' },
  Nation: { fr: 'Nation', es: 'Nación' },
  'The nation raised or committed this money itself, for development.': { fr: 'La nation a levé ou engagé ces fonds elle-même, pour son développement.', es: 'La nación obtuvo o comprometió estos fondos por sí misma, para su desarrollo.' },
  'Arranged by': { fr: 'Arrangée par', es: 'Estructurada por' },
  'Where the arrangers are named': { fr: 'Où les arrangeurs sont cités', es: 'Dónde se nombra a los estructuradores' },
  Reported: { fr: 'Publiée', es: 'Publicada' },
  'by {x}': { fr: 'par {x}', es: 'por {x}' },
  'Read the report at {x}': { fr: 'Lire l’article sur {x}', es: 'Leer la noticia en {x}' },
  'Where {x} stands': { fr: 'Où en est {x}', es: 'Dónde está {x}' },
  'Furthest from reach': { fr: 'Le plus loin d’être atteint', es: 'Lo más lejos de alcanzarse' },
  'Open the {x} blueprint': { fr: 'Ouvrir le plan de {x}', es: 'Abrir el plan de {x}' },
  'Follow {x}': { fr: 'Suivre {x}', es: 'Seguir a {x}' },
  'More deals in {x}': { fr: 'Autres opérations en {x}', es: 'Más operaciones en {x}' },
  'The deal room': { fr: 'La salle de l’opération', es: 'La sala de la operación' },
  'Ask who arranged it, what it finances and what comes next. Every message is checked and shown in English.': { fr: 'Demandez qui l’a arrangée, ce qu’elle finance et la suite. Chaque message est vérifié et affiché en anglais.', es: 'Pregunte quién la estructuró, qué financia y qué viene después. Cada mensaje se revisa y se muestra en inglés.' },
  'Write a post about this deal': { fr: 'Publier sur cette opération', es: 'Publicar sobre esta operación' },
  'Headlines and term sheets in {x} arrive within the hour for new deals.': { fr: 'Les titres et les fiches en {x} arrivent dans l’heure pour les nouvelles opérations.', es: 'Los titulares y las fichas en {x} llegan en menos de una hora para las nuevas operaciones.' },
};
