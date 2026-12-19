// How each instrument works, in a line, for the second question of a Deal Story ("How is it being financed?").
// One line for each of the 44 instruments of the checked list (lib/lang.tsx), in English, French and Spanish.
// Written by Perfect Nations as general explanations; the terms of each deal stay those of its term sheet.
import type { Lang } from './lang';

const HOW: Record<string, { en: string; fr: string; es: string }> = {
  'Development bank loan': {
    en: 'A loan from a development bank, usually cheaper and longer than a commercial loan, repaid by the borrower over many years.',
    fr: 'Un prêt d’une banque de développement, en général moins cher et plus long qu’un prêt commercial, remboursé par l’emprunteur sur de nombreuses années.',
    es: 'Un préstamo de un banco de desarrollo, por lo general más barato y a más largo plazo que uno comercial, que el prestatario devuelve en muchos años.',
  },
  'Development bank financing': {
    en: 'Money from a development bank (loans, grants, guarantees or a mix) committed to a programme or a project.',
    fr: 'Des fonds d’une banque de développement (prêts, dons, garanties ou une combinaison) engagés pour un programme ou un projet.',
    es: 'Fondos de un banco de desarrollo (préstamos, donaciones, garantías o una combinación) comprometidos para un programa o un proyecto.',
  },
  'Development bank grant': {
    en: 'Money from a development bank that does not have to be repaid, mostly for the poorest nations or for public goods.',
    fr: 'Des fonds d’une banque de développement qui n’ont pas à être remboursés, surtout pour les nations les plus pauvres ou les biens publics.',
    es: 'Fondos de un banco de desarrollo que no hay que devolver, sobre todo para las naciones más pobres o para bienes públicos.',
  },
  'Development bank facility': {
    en: 'A line of financing a development bank opens for a borrower, drawn in parts as the programme needs it.',
    fr: 'Une ligne de financement qu’une banque de développement ouvre à un emprunteur, tirée par tranches selon les besoins du programme.',
    es: 'Una línea de financiación que un banco de desarrollo abre a un prestatario, que se usa por tramos según lo necesite el programa.',
  },
  Eurobond: {
    en: 'A bond a nation or company sells to international investors in a foreign currency, usually dollars or euros, with interest paid along the way.',
    fr: 'Une obligation qu’une nation ou une entreprise vend à des investisseurs internationaux en devise étrangère, souvent en dollars ou en euros, avec des intérêts versés au fil du temps.',
    es: 'Un bono que una nación o empresa vende a inversores internacionales en moneda extranjera, por lo general dólares o euros, con intereses pagados a lo largo del tiempo.',
  },
  Guarantee: {
    en: 'A strong institution promises to pay if the borrower cannot, so lenders take less risk and lend more, for longer, at a lower price.',
    fr: 'Une institution solide promet de payer si l’emprunteur ne le peut pas : les prêteurs prennent moins de risque et prêtent davantage, plus longtemps, moins cher.',
    es: 'Una institución sólida promete pagar si el prestatario no puede: los prestamistas asumen menos riesgo y prestan más, a más plazo y a menor precio.',
  },
  'IMF programme': {
    en: 'Financing from the International Monetary Fund, released in instalments as a nation carries out agreed reforms to steady its economy.',
    fr: 'Un financement du Fonds monétaire international, versé par tranches à mesure que la nation applique les réformes convenues pour stabiliser son économie.',
    es: 'Financiación del Fondo Monetario Internacional, desembolsada por tramos a medida que la nación aplica las reformas acordadas para estabilizar su economía.',
  },
  Sukuk: {
    en: 'An Islamic finance certificate: investors share in the income of real assets instead of earning interest.',
    fr: 'Un certificat de la finance islamique : les investisseurs partagent les revenus d’actifs réels au lieu de percevoir des intérêts.',
    es: 'Un certificado de las finanzas islámicas: los inversores participan en los ingresos de activos reales en lugar de cobrar intereses.',
  },
  'Liability management': {
    en: 'A borrower reworks debts it already owes, buying back, exchanging or extending its bonds, to cut the cost or push repayments further out.',
    fr: 'Un emprunteur réaménage des dettes existantes, en rachetant, échangeant ou prolongeant ses obligations, pour en réduire le coût ou repousser les remboursements.',
    es: 'Un prestatario reorganiza deudas que ya tiene, recomprando, canjeando o prolongando sus bonos, para reducir el costo o aplazar los pagos.',
  },
  'Results-based finance': {
    en: 'Money is paid out only when agreed results are reached and checked, so funding follows outcomes rather than spending.',
    fr: 'Les fonds ne sont versés que lorsque les résultats convenus sont atteints et vérifiés : le financement suit les résultats, pas les dépenses.',
    es: 'El dinero solo se desembolsa cuando se alcanzan y verifican los resultados acordados: la financiación sigue a los resultados, no al gasto.',
  },
  'Green bond': {
    en: 'A bond whose money is kept for environmental projects, such as clean energy, clean transport or climate resilience, with reports to investors.',
    fr: 'Une obligation dont les fonds sont réservés à des projets environnementaux, comme l’énergie propre, les transports propres ou la résilience climatique, avec des rapports aux investisseurs.',
    es: 'Un bono cuyos fondos se reservan para proyectos ambientales, como energía limpia, transporte limpio o resiliencia climática, con informes a los inversores.',
  },
  'Catastrophe bond': {
    en: 'Investors put up money that goes to the issuer if a defined disaster strikes; if none does, they get it back with a high return.',
    fr: 'Les investisseurs apportent des fonds versés à l’émetteur si une catastrophe définie survient ; sinon, ils les récupèrent avec un rendement élevé.',
    es: 'Los inversores aportan dinero que pasa al emisor si ocurre un desastre definido; si no ocurre, lo recuperan con un rendimiento alto.',
  },
  'Project finance': {
    en: 'Lenders are repaid from the cash one project earns, such as a power plant or a toll road, not from its owners’ balance sheets.',
    fr: 'Les prêteurs sont remboursés par les revenus d’un seul projet, comme une centrale ou une autoroute à péage, et non par le bilan de ses propriétaires.',
    es: 'Los prestamistas cobran con el dinero que genera un solo proyecto, como una central eléctrica o una autopista de peaje, no con el balance de sus dueños.',
  },
  'Blended finance': {
    en: 'Public or philanthropic money takes on extra risk or cost so that private investors join a deal they would otherwise avoid.',
    fr: 'Des fonds publics ou philanthropiques prennent un surcroît de risque ou de coût pour que des investisseurs privés rejoignent une opération qu’ils éviteraient sinon.',
    es: 'Fondos públicos o filantrópicos asumen un riesgo o un costo adicional para que los inversores privados se sumen a una operación que de otro modo evitarían.',
  },
  'Contingent credit': {
    en: 'A credit line agreed in advance and drawn only when a defined shock strikes, such as a disaster or a crisis, so money arrives fast.',
    fr: 'Une ligne de crédit convenue à l’avance et tirée seulement lorsqu’un choc défini survient, catastrophe ou crise, pour que l’argent arrive vite.',
    es: 'Una línea de crédito acordada de antemano que solo se usa cuando ocurre un choque definido, como un desastre o una crisis, para que el dinero llegue rápido.',
  },
  'Forest fund': {
    en: 'A fund that pays for forests to be protected or restored, often paying for results such as checked cuts in deforestation.',
    fr: 'Un fonds qui finance la protection ou la restauration des forêts, souvent en payant des résultats comme une baisse vérifiée de la déforestation.',
    es: 'Un fondo que paga la protección o la restauración de bosques, a menudo por resultados como una reducción verificada de la deforestación.',
  },
  'Bilateral loan': {
    en: 'A loan from one government, or its development agency, to another government.',
    fr: 'Un prêt d’un gouvernement, ou de son agence de développement, à un autre gouvernement.',
    es: 'Un préstamo de un gobierno, o de su agencia de desarrollo, a otro gobierno.',
  },
  'Local-currency bond': {
    en: 'A bond sold and repaid in the borrower’s own currency, so a falling exchange rate does not raise what it owes.',
    fr: 'Une obligation vendue et remboursée dans la monnaie de l’emprunteur : une baisse du taux de change n’alourdit pas sa dette.',
    es: 'Un bono vendido y pagado en la moneda del propio prestatario: una caída del tipo de cambio no aumenta lo que debe.',
  },
  'Sustainability bond': {
    en: 'A bond whose money goes to a mix of green and social projects, with reports to investors on how it was used.',
    fr: 'Une obligation dont les fonds vont à un ensemble de projets verts et sociaux, avec des rapports aux investisseurs sur leur emploi.',
    es: 'Un bono cuyos fondos van a una combinación de proyectos verdes y sociales, con informes a los inversores sobre su uso.',
  },
  'EU loan': {
    en: 'A loan from the European Union to a nation, often tied to agreed reforms or to a recovery and investment plan.',
    fr: 'Un prêt de l’Union européenne à une nation, souvent lié à des réformes convenues ou à un plan de relance et d’investissement.',
    es: 'Un préstamo de la Unión Europea a una nación, a menudo ligado a reformas acordadas o a un plan de recuperación e inversión.',
  },
  'Syndicated loan': {
    en: 'One large loan shared by a group of banks, led by arrangers who shape it and bring in the other lenders.',
    fr: 'Un grand prêt partagé entre plusieurs banques, mené par des arrangeurs qui le structurent et réunissent les autres prêteurs.',
    es: 'Un gran préstamo repartido entre varios bancos, liderado por estructuradores que lo diseñan y reúnen a los demás prestamistas.',
  },
  'Parametric insurance': {
    en: 'Insurance that pays a set amount when a measured trigger is reached, such as rainfall or wind speed, without waiting to assess losses.',
    fr: 'Une assurance qui verse un montant fixé dès qu’un seuil mesuré est atteint, pluie ou vitesse du vent, sans attendre l’évaluation des pertes.',
    es: 'Un seguro que paga una suma fija cuando se alcanza un umbral medido, como la lluvia o la velocidad del viento, sin esperar a evaluar las pérdidas.',
  },
  'Budget support': {
    en: 'Money paid straight into a nation’s budget to finance its own development plan, usually alongside agreed reforms.',
    fr: 'Des fonds versés directement au budget d’une nation pour financer son propre plan de développement, en général avec des réformes convenues.',
    es: 'Dinero que se ingresa directamente en el presupuesto de una nación para financiar su propio plan de desarrollo, por lo general junto a reformas acordadas.',
  },
  'Private equity fund': {
    en: 'A fund that buys stakes in private companies, helps them grow and sells the stakes some years later.',
    fr: 'Un fonds qui prend des participations dans des entreprises privées, les aide à croître et revend ces participations quelques années plus tard.',
    es: 'Un fondo que compra participaciones en empresas privadas, las ayuda a crecer y vende esas participaciones años después.',
  },
  'Equity investment': {
    en: 'An investor buys a share of a company, sharing in its risk and earning from its profits and growth.',
    fr: 'Un investisseur achète une part d’une entreprise, en partage le risque et tire profit de ses bénéfices et de sa croissance.',
    es: 'Un inversor compra una parte de una empresa, comparte su riesgo y gana con sus beneficios y su crecimiento.',
  },
  'Panda bond': {
    en: 'A bond sold in China, in renminbi, by a borrower from outside China.',
    fr: 'Une obligation vendue en Chine, en renminbi, par un emprunteur étranger à la Chine.',
    es: 'Un bono vendido en China, en renminbi, por un prestatario de fuera de China.',
  },
  'Currency hedge': {
    en: 'A contract that fixes or caps the cost of exchanging currencies, shielding a borrower or investor from swings in exchange rates.',
    fr: 'Un contrat qui fixe ou plafonne le coût du change, protégeant un emprunteur ou un investisseur des variations des taux de change.',
    es: 'Un contrato que fija o limita el costo de cambiar divisas y protege a un prestatario o inversor de las oscilaciones del tipo de cambio.',
  },
  'Tokenised bond': {
    en: 'A bond issued and recorded as digital tokens on a ledger, which can make settlement faster and ownership easier to trace.',
    fr: 'Une obligation émise et enregistrée sous forme de jetons numériques sur un registre, ce qui peut accélérer le règlement et faciliter le suivi de la propriété.',
    es: 'Un bono emitido y registrado como fichas digitales en un registro, lo que puede agilizar la liquidación y facilitar el seguimiento de la propiedad.',
  },
  'Tokenised note': {
    en: 'A short or medium-term debt note issued and recorded as digital tokens on a ledger.',
    fr: 'Un titre de créance à court ou moyen terme émis et enregistré sous forme de jetons numériques sur un registre.',
    es: 'Un pagaré a corto o medio plazo emitido y registrado como fichas digitales en un registro.',
  },
  'Social bond': {
    en: 'A bond whose money goes to social projects, such as health, education, housing or jobs, with reports to investors.',
    fr: 'Une obligation dont les fonds vont à des projets sociaux, santé, éducation, logement ou emploi, avec des rapports aux investisseurs.',
    es: 'Un bono cuyos fondos van a proyectos sociales, como salud, educación, vivienda o empleo, con informes a los inversores.',
  },
  'Biodiversity bond': {
    en: 'A bond whose money, or whose terms, are tied to protecting or restoring nature and the species it holds.',
    fr: 'Une obligation dont les fonds, ou les conditions, sont liés à la protection ou à la restauration de la nature et des espèces qu’elle abrite.',
    es: 'Un bono cuyos fondos, o cuyas condiciones, están ligados a proteger o restaurar la naturaleza y las especies que alberga.',
  },
  'Quasi-sovereign bond': {
    en: 'A bond sold by a state-owned company or agency, which investors see as close to the nation’s own credit.',
    fr: 'Une obligation émise par une entreprise ou une agence publique, que les investisseurs jugent proche du crédit de la nation elle-même.',
    es: 'Un bono vendido por una empresa o agencia estatal, que los inversores consideran cercano al crédito de la propia nación.',
  },
  Securitisation: {
    en: 'Loans or other income streams are pooled and sold to investors as securities, freeing the lender to lend again.',
    fr: 'Des prêts ou d’autres flux de revenus sont regroupés et vendus à des investisseurs sous forme de titres, ce qui permet au prêteur de prêter à nouveau.',
    es: 'Préstamos u otros flujos de ingresos se agrupan y se venden a inversores como valores, lo que permite al prestamista volver a prestar.',
  },
  'Climate fund grant': {
    en: 'Money from a climate fund that does not have to be repaid, for adapting to climate change or for cleaner growth.',
    fr: 'Des fonds d’un fonds climatique qui n’ont pas à être remboursés, pour l’adaptation au changement climatique ou une croissance plus propre.',
    es: 'Fondos de un fondo climático que no hay que devolver, para adaptarse al cambio climático o para un crecimiento más limpio.',
  },
  'EU growth facility': {
    en: 'A European Union facility that combines grants and loans to support reforms and investment in a group of nations.',
    fr: 'Une facilité de l’Union européenne qui combine dons et prêts pour soutenir les réformes et l’investissement dans un groupe de nations.',
    es: 'Un mecanismo de la Unión Europea que combina donaciones y préstamos para apoyar reformas e inversión en un grupo de naciones.',
  },
  'Debt-for-development swap': {
    en: 'Creditors cancel or cut part of a nation’s debt, and the nation spends the savings on agreed development goals.',
    fr: 'Les créanciers annulent ou réduisent une partie de la dette d’une nation, qui consacre les économies à des objectifs de développement convenus.',
    es: 'Los acreedores cancelan o reducen parte de la deuda de una nación, que destina el ahorro a objetivos de desarrollo acordados.',
  },
  'Municipal bond': {
    en: 'A bond sold by a city or local government to pay for local infrastructure and services.',
    fr: 'Une obligation émise par une ville ou une collectivité locale pour financer des infrastructures et des services locaux.',
    es: 'Un bono vendido por una ciudad o un gobierno local para pagar infraestructuras y servicios locales.',
  },
  'Credit insurance': {
    en: 'Insurance that pays a lender or an exporter if a borrower or a buyer fails to pay.',
    fr: 'Une assurance qui indemnise un prêteur ou un exportateur si un emprunteur ou un acheteur ne paie pas.',
    es: 'Un seguro que paga a un prestamista o a un exportador si un prestatario o un comprador no paga.',
  },
  'EU recovery funds': {
    en: 'European Union grants and loans that help member nations recover from a crisis, released as agreed milestones are met.',
    fr: 'Des dons et prêts de l’Union européenne qui aident les États membres à se relever d’une crise, versés à mesure que les étapes convenues sont atteintes.',
    es: 'Donaciones y préstamos de la Unión Europea que ayudan a los Estados miembros a recuperarse de una crisis, desembolsados a medida que se cumplen los hitos acordados.',
  },
  'Pooled bond': {
    en: 'Several smaller borrowers, such as cities or utilities, issue one bond together and reach investors none could reach alone.',
    fr: 'Plusieurs petits emprunteurs, villes ou services publics, émettent ensemble une obligation et atteignent des investisseurs qu’aucun n’atteindrait seul.',
    es: 'Varios prestatarios pequeños, como ciudades o empresas de servicios, emiten juntos un bono y llegan a inversores que ninguno alcanzaría solo.',
  },
  'Venture capital fund': {
    en: 'A fund that invests in young, fast-growing companies in exchange for a share of their ownership.',
    fr: 'Un fonds qui investit dans de jeunes entreprises à forte croissance en échange d’une part de leur capital.',
    es: 'Un fondo que invierte en empresas jóvenes de rápido crecimiento a cambio de una parte de su propiedad.',
  },
  'Debt-for-nature swap': {
    en: 'Part of a nation’s debt is cancelled or refinanced more cheaply, and the savings pay for protecting nature.',
    fr: 'Une partie de la dette d’une nation est annulée ou refinancée à moindre coût, et les économies financent la protection de la nature.',
    es: 'Parte de la deuda de una nación se cancela o se refinancia más barata, y el ahorro paga la protección de la naturaleza.',
  },
  'Transition bond': {
    en: 'A bond that finances a high-emitting company or sector as it moves to lower emissions.',
    fr: 'Une obligation qui finance une entreprise ou un secteur très émetteur dans sa transition vers moins d’émissions.',
    es: 'Un bono que financia a una empresa o un sector muy emisor en su transición hacia menos emisiones.',
  },
  'Currency swap': {
    en: 'Two parties exchange sums in two currencies and swap them back later, so each can borrow or pay in the currency it needs.',
    fr: 'Deux parties échangent des sommes dans deux devises puis les rééchangent plus tard, pour que chacune emprunte ou paie dans la devise dont elle a besoin.',
    es: 'Dos partes intercambian sumas en dos monedas y las devuelven más tarde, para que cada una pueda pedir prestado o pagar en la moneda que necesita.',
  },
};

// How an instrument works, in the chosen language, or null for an instrument outside the checked list.
export function howItWorks(instrument: string | null | undefined, lang: Lang): string | null {
  if (!instrument) return null;
  const x = HOW[instrument];
  return x ? x[lang] ?? x.en : null;
}
export const INSTRUMENT_COUNT = Object.keys(HOW).length;
