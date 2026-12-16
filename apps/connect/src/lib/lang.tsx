// The language of the deals: English, French or Spanish, chosen on the Deals tab and kept on the phone.
// Deal headlines and term sheets come translated from public.deal_text; the words of the app come from DICT below.
import React, { createContext, useContext, useEffect, useState } from 'react';
import { NATION_NAMES } from './nationNames';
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
// An instrument in the chosen language: the checked list first, then the deal's own translation, then English.
export function useDealType() {
  const t = useT();
  return (type: string | null | undefined, translated?: string | null) => {
    if (!type) return translated ?? '';
    const known = t(type);
    return known !== type ? known : translated ?? type;
  };
}
// A nation's name in the chosen language, by its two-letter code (English names stay as published).
export function useNationName() {
  const { lang } = useLang();
  return (name: string, iso2?: string | null) => {
    if (lang === 'en' || !iso2) return name;
    const n = NATION_NAMES[iso2.toUpperCase()];
    return n ? n[lang === 'fr' ? 0 : 1] : name;
  };
}
export const locale = (lang: Lang) => (lang === 'fr' ? 'fr-FR' : lang === 'es' ? 'es-ES' : 'en-GB');

const DICT: Record<string, { fr: string; es: string }> = {
  'No deal in Latest news names “{q}”.': { fr: 'Aucune opération de l’actualité ne mentionne « {q} ».', es: 'Ninguna operación de la actualidad menciona «{q}».' },
  'Every deal: {n} found. Open ›': { fr: 'Toutes les opérations : {n} trouvée(s). Ouvrir ›', es: 'Todas las operaciones: {n} encontrada(s). Abrir ›' },
  'Search it in Every deal ›': { fr: 'Cherchez dans Toutes les opérations ›', es: 'Búsquelo en Todas las operaciones ›' },
  'Every deal holds 3,300 deals for members. Open ›': { fr: 'Toutes les opérations : 3 300 opérations pour les membres. Ouvrir ›', es: 'Todas las operaciones: 3.300 operaciones para los miembros. Abrir ›' },
  'Search members: a name, an institution, a city, a country': { fr: 'Chercher des membres : un nom, une institution, une ville, un pays', es: 'Buscar miembros: un nombre, una institución, una ciudad, un país' },
  'Email notifications': { fr: 'Notifications par e-mail', es: 'Notificaciones por correo' },
  'Join the Community to choose your email notifications.': { fr: 'Rejoignez la Communauté pour choisir vos notifications par e-mail.', es: 'Únase a la Comunidad para elegir sus notificaciones por correo.' },
  'Your notifications and topic alerts also come by email from contact@perfectnations.com, to {e}.': { fr: 'Vos notifications et vos alertes de sujets arrivent aussi par e-mail, de contact@perfectnations.com, à {e}.', es: 'Sus notificaciones y alertas de temas también llegan por correo, desde contact@perfectnations.com, a {e}.' },
  'As they happen': { fr: 'Dès qu’elles arrivent', es: 'En cuanto llegan' },
  'New notifications arrive in one email, at most one every five minutes.': { fr: 'Les nouvelles notifications arrivent dans un seul e-mail, au plus un toutes les cinq minutes.', es: 'Las nuevas notificaciones llegan en un solo correo, como máximo uno cada cinco minutos.' },
  'Once a day': { fr: 'Une fois par jour', es: 'Una vez al día' },
  'One summary each morning at 8 am New York time.': { fr: 'Un résumé chaque matin à 8 h, heure de New York.', es: 'Un resumen cada mañana a las 8, hora de Nueva York.' },
  'Never': { fr: 'Jamais', es: 'Nunca' },
  'Notifications stay in the app only.': { fr: 'Les notifications restent dans l’application.', es: 'Las notificaciones quedan solo en la aplicación.' },
  'Emails say who did what and link to the app. The words of your messages are never sent by email.': { fr: 'Les e-mails disent qui a fait quoi et renvoient à l’application. Le texte de vos messages n’est jamais envoyé par e-mail.', es: 'Los correos dicen quién hizo qué y enlazan a la aplicación. El texto de sus mensajes nunca se envía por correo.' },
  'Deals since March 2026: the news, term sheets and the Perfect Nations analysis.': { fr: 'Les opérations depuis mars 2026 : l’actualité, les fiches de termes et l’analyse de Perfect Nations.', es: 'Operaciones desde marzo de 2026: la noticia, las fichas de términos y el análisis de Perfect Nations.' },
  'Every deal of 195 nations since 2006, from the capital instruments registers.': { fr: 'Toutes les opérations de 195 nations depuis 2006, tirées des registres des instruments de capital.', es: 'Todas las operaciones de 195 naciones desde 2006, de los registros de instrumentos de capital.' },
  'Every deal in {x}': { fr: 'Toutes les opérations · {x}', es: 'Todas las operaciones · {x}' },
  'This deal is no longer in the register': { fr: 'Cette opération ne figure plus au registre', es: 'Esta operación ya no figura en el registro' },
  'It may have been updated by a Steward. Search Every deal to find it.': { fr: 'Elle a peut-être été mise à jour. Cherchez-la dans Toutes les opérations.', es: 'Puede que se haya actualizado. Búsquela en Todas las operaciones.' },
  'Join to see every deal': { fr: 'Rejoignez la Communauté pour voir toutes les opérations', es: 'Únase para ver todas las operaciones' },
  'Members': { fr: 'Membres', es: 'Miembros' },
  'Find members': { fr: 'Trouver des membres', es: 'Buscar miembros' },
  'See all members': { fr: 'Voir tous les membres', es: 'Ver todos los miembros' },
  'Find members by name, institution or country.': { fr: 'Trouvez des membres par nom, institution ou pays.', es: 'Busque miembros por nombre, institución o país.' },
  'Search members: a name, an institution, a country': { fr: 'Chercher des membres : un nom, une institution, un pays', es: 'Buscar miembros: un nombre, una institución, un país' },
  'All members': { fr: 'Tous les membres', es: 'Todos los miembros' },
  'All members · {n}': { fr: 'Tous les membres · {n}', es: 'Todos los miembros · {n}' },
  '{n} found': { fr: '{n} trouvé(s)', es: '{n} encontrado(s)' },
  'Government': { fr: 'Gouvernement', es: 'Gobierno' },
  'Development banks': { fr: 'Banques de développement', es: 'Bancos de desarrollo' },
  'Banks and investors': { fr: 'Banques et investisseurs', es: 'Bancos e inversores' },
  'Companies': { fr: 'Entreprises', es: 'Empresas' },
  'Foundations and civil society': { fr: 'Fondations et société civile', es: 'Fundaciones y sociedad civil' },
  'Students and universities': { fr: 'Étudiants et universités', es: 'Estudiantes y universidades' },
  'Media': { fr: 'Médias', es: 'Medios' },
  'Development bank': { fr: 'Banque de développement', es: 'Banco de desarrollo' },
  'Investor': { fr: 'Investisseur', es: 'Inversor' },
  'Bank': { fr: 'Banque', es: 'Banco' },
  'Company': { fr: 'Entreprise', es: 'Empresa' },
  'Foundation': { fr: 'Fondation', es: 'Fundación' },
  'Civil society': { fr: 'Société civile', es: 'Sociedad civil' },
  'Academia': { fr: 'Université', es: 'Academia' },
  'Student': { fr: 'Étudiant', es: 'Estudiante' },
  'Other': { fr: 'Autre', es: 'Otro' },
  'Message': { fr: 'Message', es: 'Mensaje' },
  'Accept': { fr: 'Accepter', es: 'Aceptar' },
  'Meet the members': { fr: 'Rencontrez les membres', es: 'Conozca a los miembros' },
  'Tell members what you do': { fr: 'Dites aux membres ce que vous faites', es: 'Cuente a los miembros a qué se dedica' },
  'Add your field, institution and country, so members can find you.': { fr: 'Ajoutez votre domaine, votre institution et votre pays, pour que les membres vous trouvent.', es: 'Añada su ámbito, su institución y su país, para que los miembros puedan encontrarle.' },
  'You are the first member here': { fr: 'Vous êtes le premier membre ici', es: 'Es el primer miembro aquí' },
  'Invite colleagues to join the Community.': { fr: 'Invitez vos collègues à rejoindre la Communauté.', es: 'Invite a sus colegas a unirse a la Comunidad.' },
  'No members match': { fr: 'Aucun membre ne correspond', es: 'Ningún miembro coincide' },
  'Try another name, institution or country, or another field.': { fr: 'Essayez un autre nom, une autre institution, un autre pays ou un autre domaine.', es: 'Pruebe otro nombre, institución, país u otro ámbito.' },
  // The laptop columns
  'Deals': { fr: 'Opérations', es: 'Operaciones' },
  'Community': { fr: 'Communauté', es: 'Comunidad' },
  'Messages': { fr: 'Messages', es: 'Mensajes' },
  'Notifications': { fr: 'Notifications', es: 'Notificaciones' },
  'Profile': { fr: 'Profil', es: 'Perfil' },
  'Join or sign in': { fr: 'Rejoindre ou se connecter', es: 'Unirse o iniciar sesión' },
  'Write a post': { fr: 'Publier', es: 'Publicar' },
  'On the website': { fr: 'Sur le site', es: 'En el sitio web' },
  'Blueprints': { fr: 'Plans', es: 'Planes' },
  'State of Nations': { fr: 'State of Nations', es: 'State of Nations' },
  'Community Rules': { fr: 'Règles de la Communauté', es: 'Normas de la Comunidad' },
  'People you may know': { fr: 'Personnes que vous connaissez peut-être', es: 'Personas que quizá conozca' },
  'Asked': { fr: 'Demandé', es: 'Solicitado' },
  'Connect': { fr: 'Se connecter', es: 'Conectar' },
  'As members join and follow nations, people you may know appear here.': { fr: 'À mesure que des membres rejoignent la Communauté et suivent des nations, les personnes que vous connaissez peut-être apparaissent ici.', es: 'A medida que los miembros se unen y siguen naciones, aquí aparecen las personas que quizá conozca.' },
  'Meet the people behind the deals': { fr: 'Rencontrez les personnes derrière les opérations', es: 'Conozca a las personas detrás de las operaciones' },
  'Join the Community, free, to connect with officials, bankers and students in 195 nations.': { fr: 'Rejoignez gratuitement la Communauté pour échanger avec des responsables publics, des banquiers et des étudiants de 195 nations.', es: 'Únase gratis a la Comunidad para conectar con funcionarios, banqueros y estudiantes de 195 naciones.' },
  'Who the Community is for': { fr: 'À qui s’adresse la Communauté', es: 'Para quién es la Comunidad' },
  'Government officials': { fr: 'Responsables publics', es: 'Funcionarios públicos' },
  'Share what your nation needs to finance its own way to the BASE standards.': { fr: 'Dites ce que votre nation doit financer pour atteindre par elle-même les normes BASE.', es: 'Comparta lo que su nación necesita financiar para alcanzar por sí misma los estándares BASE.' },
  'Bankers and investors': { fr: 'Banquiers et investisseurs', es: 'Banqueros e inversores' },
  'Follow every deal, its terms and the people behind it.': { fr: 'Suivez chaque opération, ses conditions et les personnes qui la portent.', es: 'Siga cada operación, sus condiciones y las personas que la impulsan.' },
  'Students': { fr: 'Étudiants', es: 'Estudiantes' },
  'Learn how capital is made to do good, one real deal at a time.': { fr: 'Apprenez comment le capital sert le bien commun, une opération réelle après l’autre.', es: 'Aprenda cómo el capital se pone al servicio del bien, una operación real tras otra.' },
  'New member': { fr: 'Nouveau membre', es: 'Nuevo miembro' },
  'Perfect Nations member': { fr: 'Membre de Perfect Nations', es: 'Miembro de Perfect Nations' },
  // Every deal (the registers)
  'Latest news': { fr: 'Dernières nouvelles', es: 'Últimas noticias' },
  'Every deal': { fr: 'Toutes les opérations', es: 'Todas las operaciones' },
  'Every deal · {n}': { fr: 'Toutes les opérations · {n}', es: 'Todas las operaciones · {n}' },
  'Search every deal: a nation, a funder, an idea': { fr: 'Chercher parmi toutes les opérations : une nation, un financeur, une idée', es: 'Buscar en todas las operaciones: una nación, un financiador, una idea' },
  'words and meaning': { fr: 'mots et sens', es: 'palabras y sentido' },
  'searching…': { fr: 'recherche…', es: 'buscando…' },
  'You are seeing {a} of {b} deals.': { fr: 'Vous voyez {a} opérations sur {b}.', es: 'Está viendo {a} de {b} operaciones.' },
  'Join the Community, free, to see every deal of {n} nations.': { fr: 'Rejoignez gratuitement la Communauté pour voir toutes les opérations de {n} nations.', es: 'Únase gratis a la Comunidad para ver todas las operaciones de {n} naciones.' },
  'Try fewer words or fewer topics.': { fr: 'Essayez moins de mots ou de thèmes.', es: 'Pruebe con menos palabras o menos temas.' },
  'More': { fr: 'Plus', es: 'Más' },
  'Less': { fr: 'Moins', es: 'Menos' },
  'Asia': { fr: 'Asie', es: 'Asia' },
  'Oceania': { fr: 'Océanie', es: 'Oceanía' },
  'Climate': { fr: 'Climat', es: 'Clima' },
  'Trade': { fr: 'Commerce', es: 'Comercio' },
  'Governance': { fr: 'Gouvernance', es: 'Gobernanza' },
  'Transport': { fr: 'Transport', es: 'Transporte' },
  'Digital': { fr: 'Numérique', es: 'Digital' },
  // The instruments, translated once and checked (the AI translation is used only for a new instrument).
  'Development bank loan': { fr: 'Prêt de banque de développement', es: 'Préstamo de banco de desarrollo' },
  'Development bank financing': { fr: 'Financement de banque de développement', es: 'Financiación de banco de desarrollo' },
  'Development bank grant': { fr: 'Don de banque de développement', es: 'Donación de banco de desarrollo' },
  'Development bank facility': { fr: 'Facilité de banque de développement', es: 'Facilidad de banco de desarrollo' },
  'Eurobond': { fr: 'Euro-obligation', es: 'Eurobono' },
  'Guarantee': { fr: 'Garantie', es: 'Garantía' },
  'IMF programme': { fr: 'Programme du FMI', es: 'Programa del FMI' },
  'Sukuk': { fr: 'Sukuk', es: 'Sukuk' },
  'Liability management': { fr: 'Gestion du passif', es: 'Gestión de pasivos' },
  'Results-based finance': { fr: 'Financement axé sur les résultats', es: 'Financiación basada en resultados' },
  'Green bond': { fr: 'Obligation verte', es: 'Bono verde' },
  'Catastrophe bond': { fr: 'Obligation catastrophe', es: 'Bono catastrófico' },
  'Project finance': { fr: 'Financement de projet', es: 'Financiación de proyectos' },
  'Blended finance': { fr: 'Financement mixte', es: 'Financiación combinada' },
  'Contingent credit': { fr: 'Crédit conditionnel', es: 'Crédito contingente' },
  'Forest fund': { fr: 'Fonds forestier', es: 'Fondo forestal' },
  'Bilateral loan': { fr: 'Prêt bilatéral', es: 'Préstamo bilateral' },
  'Local-currency bond': { fr: 'Obligation en monnaie locale', es: 'Bono en moneda local' },
  'Sustainability bond': { fr: 'Obligation durable', es: 'Bono sostenible' },
  'EU loan': { fr: 'Prêt de l’UE', es: 'Préstamo de la UE' },
  'Syndicated loan': { fr: 'Prêt syndiqué', es: 'Préstamo sindicado' },
  'Parametric insurance': { fr: 'Assurance paramétrique', es: 'Seguro paramétrico' },
  'Budget support': { fr: 'Appui budgétaire', es: 'Apoyo presupuestario' },
  'Private equity fund': { fr: 'Fonds de capital-investissement', es: 'Fondo de capital privado' },
  'Equity investment': { fr: 'Prise de participation', es: 'Inversión en capital' },
  'Panda bond': { fr: 'Obligation panda', es: 'Bono panda' },
  'Currency hedge': { fr: 'Couverture de change', es: 'Cobertura cambiaria' },
  'Tokenised bond': { fr: 'Obligation tokenisée', es: 'Bono tokenizado' },
  'Tokenised note': { fr: 'Titre tokenisé', es: 'Título tokenizado' },
  'Social bond': { fr: 'Obligation sociale', es: 'Bono social' },
  'Biodiversity bond': { fr: 'Obligation biodiversité', es: 'Bono de biodiversidad' },
  'Quasi-sovereign bond': { fr: 'Obligation quasi souveraine', es: 'Bono cuasisoberano' },
  'Securitisation': { fr: 'Titrisation', es: 'Titulización' },
  'Climate fund grant': { fr: 'Don d’un fonds climatique', es: 'Donación de un fondo climático' },
  'EU growth facility': { fr: 'Facilité de croissance de l’UE', es: 'Facilidad de crecimiento de la UE' },
  'Debt-for-development swap': { fr: 'Échange de dette contre développement', es: 'Canje de deuda por desarrollo' },
  'Municipal bond': { fr: 'Obligation municipale', es: 'Bono municipal' },
  'Credit insurance': { fr: 'Assurance-crédit', es: 'Seguro de crédito' },
  'EU recovery funds': { fr: 'Fonds de relance de l’UE', es: 'Fondos de recuperación de la UE' },
  'Pooled bond': { fr: 'Obligation groupée', es: 'Bono agrupado' },
  'Venture capital fund': { fr: 'Fonds de capital-risque', es: 'Fondo de capital riesgo' },
  'Debt-for-nature swap': { fr: 'Échange de dette contre nature', es: 'Canje de deuda por naturaleza' },
  'Transition bond': { fr: 'Obligation de transition', es: 'Bono de transición' },
  'Currency swap': { fr: 'Swap de devises', es: 'Swap de divisas' },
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
  'Full deal · 1 post': { fr: 'Le dossier · 1 publication', es: 'La operación · 1 publicación' },
  'Full deal · {n} posts': { fr: 'Le dossier · {n} publications', es: 'La operación · {n} publicaciones' },
  // The Deals tab
  'The deal flow of development finance': { fr: 'Le flux des financements du développement', es: 'El flujo de la financiación del desarrollo' },
  'Every new deal for the nations, and the people who make them.': { fr: 'Chaque nouvelle opération pour les nations, et les personnes qui les réalisent.', es: 'Cada nueva operación para las naciones, y las personas que las hacen posibles.' },
  'Follow nations, discuss every deal in the Community, connect with the people behind the deals.': { fr: 'Suivez les nations, discutez de chaque opération dans la Communauté, rencontrez les personnes derrière les opérations.', es: 'Siga a las naciones, comente cada operación en la Comunidad y conecte con las personas detrás de cada operación.' },
  'Join the Community': { fr: 'Rejoindre la Communauté', es: 'Unirse a la Comunidad' },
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
  'Open the {x} blueprint': { fr: 'Ouvrir le plan · {x}', es: 'Abrir el plan de {x}' },
  'Follow {x}': { fr: 'Suivre {x}', es: 'Seguir a {x}' },
  'More deals in {x}': { fr: 'Autres opérations · {x}', es: 'Más operaciones en {x}' },
  'Write a post about this deal': { fr: 'Publier sur cette opération', es: 'Publicar sobre esta operación' },
  'Your post appears in the Community feed, linked to this deal.': { fr: 'Votre publication paraît dans le fil de la Communauté, liée à cette opération.', es: 'Su publicación aparece en el muro de la Comunidad, vinculada a esta operación.' },
  'Headlines and term sheets in {x} arrive within the hour for new deals.': { fr: 'Les titres et les fiches en {x} arrivent dans l’heure pour les nouvelles opérations.', es: 'Los titulares y las fichas en {x} llegan en menos de una hora para las nuevas operaciones.' },
};
