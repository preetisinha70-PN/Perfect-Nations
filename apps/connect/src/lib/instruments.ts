// How each instrument works, and why it is used, in a line each, for the third question of a Deal Story
// ("How does this deal work?").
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

// Why each instrument is used, in a line.
const WHY: Record<string, { en: string; fr: string; es: string }> = {
  'Development bank loan': {
    en: 'It brings long-term money at a lower cost than markets, often with expert help to deliver the project.',
    fr: 'Il apporte des fonds à long terme moins chers que le marché, souvent avec une aide d’experts pour réaliser le projet.',
    es: 'Aporta dinero a largo plazo más barato que el mercado, a menudo con apoyo experto para ejecutar el proyecto.',
  },
  'Development bank financing': {
    en: 'It lets the bank fit the tool to the need: grants where there is no return, loans where there is, guarantees to draw in others.',
    fr: 'Il permet d’adapter l’outil au besoin : des dons sans rendement, des prêts quand il y en a un, des garanties pour attirer d’autres financeurs.',
    es: 'Permite ajustar la herramienta a la necesidad: donaciones sin retorno, préstamos cuando lo hay y garantías para atraer a otros.',
  },
  'Development bank grant': {
    en: 'It pays for what cannot repay a loan, such as health, schooling or recovery after a crisis, without adding to a nation’s debt.',
    fr: 'Il finance ce qui ne peut rembourser un prêt, comme la santé, l’école ou le relèvement après une crise, sans alourdir la dette.',
    es: 'Paga lo que no puede devolver un préstamo, como la salud, la escuela o la recuperación tras una crisis, sin aumentar la deuda.',
  },
  'Development bank facility': {
    en: 'It gives certainty that money will be there over several years, while paying out only as the work moves ahead.',
    fr: 'Elle garantit que les fonds seront disponibles sur plusieurs années, tout en ne les versant qu’au rythme des travaux.',
    es: 'Da la certeza de que habrá dinero durante varios años, pero solo se desembolsa a medida que avanza el trabajo.',
  },
  'Eurobond': {
    en: 'It reaches a deep pool of global investors and large sums at once, at the cost of taking on currency risk.',
    fr: 'Elle donne accès à un large vivier d’investisseurs mondiaux et à de gros montants d’un coup, au prix d’un risque de change.',
    es: 'Llega a una amplia base de inversores globales y a grandes sumas de una vez, a costa de asumir riesgo cambiario.',
  },
  'Guarantee': {
    en: 'A limited public commitment can support much larger private lending, at a lower price and for longer.',
    fr: 'Un engagement public limité peut soutenir des prêts privés bien plus importants, moins chers et plus longs.',
    es: 'Un compromiso público limitado puede sostener préstamos privados mucho mayores, más baratos y a más plazo.',
  },
  'IMF programme': {
    en: 'It steadies a nation in a crisis and often unlocks money from other lenders, who wait for the IMF’s view of the reforms.',
    fr: 'Il stabilise une nation en crise et débloque souvent les fonds d’autres prêteurs, qui attendent l’avis du FMI sur les réformes.',
    es: 'Estabiliza a una nación en crisis y a menudo desbloquea fondos de otros prestamistas, que esperan la opinión del FMI sobre las reformas.',
  },
  'Sukuk': {
    en: 'It opens the large pool of Islamic investors to a nation, tied to real assets such as roads, buildings or land.',
    fr: 'Il ouvre à une nation le vaste vivier des investisseurs islamiques, adossé à des actifs réels comme des routes, des bâtiments ou des terres.',
    es: 'Abre a una nación la amplia base de inversores islámicos, ligada a activos reales como carreteras, edificios o tierras.',
  },
  'Liability management': {
    en: 'It eases the debt a nation already carries, freeing money and time for spending at home.',
    fr: 'Elle allège la dette qu’une nation porte déjà, libérant argent et temps pour les dépenses intérieures.',
    es: 'Alivia la deuda que una nación ya tiene y libera dinero y tiempo para el gasto interno.',
  },
  'Results-based finance': {
    en: 'It ties money to what changes: funders pay for reforms done or services delivered, not for promises.',
    fr: 'Il lie l’argent à ce qui change : les financeurs paient des réformes faites ou des services rendus, pas des promesses.',
    es: 'Vincula el dinero a lo que cambia: los financiadores pagan reformas hechas o servicios prestados, no promesas.',
  },
  'Green bond': {
    en: 'It draws investors who want climate projects, and the label commits the issuer to show where the money went.',
    fr: 'Elle attire les investisseurs qui veulent des projets climatiques, et le label engage l’émetteur à montrer où va l’argent.',
    es: 'Atrae a inversores que buscan proyectos climáticos, y la etiqueta obliga al emisor a mostrar adónde fue el dinero.',
  },
  'Catastrophe bond': {
    en: 'It moves disaster risk from the nation’s budget to investors, so money is ready the moment a disaster strikes.',
    fr: 'Elle transfère le risque de catastrophe du budget national vers les investisseurs : l’argent est prêt dès que la catastrophe frappe.',
    es: 'Traslada el riesgo de desastre del presupuesto nacional a los inversores: el dinero está listo en cuanto ocurre el desastre.',
  },
  'Project finance': {
    en: 'It lets large projects be built without loading the state’s or the sponsors’ balance sheets, with risks shared by contract.',
    fr: 'Il permet de bâtir de grands projets sans charger le bilan de l’État ou des promoteurs, les risques étant répartis par contrat.',
    es: 'Permite construir grandes proyectos sin cargar el balance del Estado o de los promotores, con los riesgos repartidos por contrato.',
  },
  'Blended finance': {
    en: 'Public money is meant to draw in private money, so scarce public funds go further.',
    fr: 'L’argent public doit attirer l’argent privé, pour que des fonds publics rares aillent plus loin.',
    es: 'El dinero público busca atraer dinero privado, para que los escasos fondos públicos lleguen más lejos.',
  },
  'Contingent credit': {
    en: 'A nation does not have to wait months to borrow after a shock, when help matters most.',
    fr: 'Une nation n’a pas à attendre des mois pour emprunter après un choc, quand l’aide compte le plus.',
    es: 'Una nación no tiene que esperar meses para endeudarse tras un choque, cuando la ayuda más importa.',
  },
  'Forest fund': {
    en: 'It makes a standing forest worth more than a cleared one, to the nation and to the people who live there.',
    fr: 'Il rend une forêt debout plus précieuse qu’une forêt rasée, pour la nation et pour ceux qui y vivent.',
    es: 'Hace que un bosque en pie valga más que uno talado, para la nación y para quienes viven en él.',
  },
  'Bilateral loan': {
    en: 'It often comes on softer terms than the market and deepens ties between the two nations.',
    fr: 'Il est souvent assorti de conditions plus douces que le marché et resserre les liens entre les deux nations.',
    es: 'Suele llegar en condiciones más blandas que el mercado y estrecha los lazos entre las dos naciones.',
  },
  'Local-currency bond': {
    en: 'It keeps debt in the money the nation earns, and builds its own capital market for savers at home.',
    fr: 'Elle garde la dette dans la monnaie que gagne la nation et développe son propre marché de capitaux pour l’épargne locale.',
    es: 'Mantiene la deuda en la moneda que gana la nación y desarrolla su propio mercado de capitales para el ahorro local.',
  },
  'Sustainability bond': {
    en: 'It funds green and social goals in one issue and opens the door to investors who look for both.',
    fr: 'Elle finance des objectifs verts et sociaux en une seule émission et ouvre la porte aux investisseurs qui cherchent les deux.',
    es: 'Financia objetivos verdes y sociales en una sola emisión y abre la puerta a inversores que buscan ambos.',
  },
  'EU loan': {
    en: 'The EU borrows at its own low cost and passes that cost on, so the nation borrows more cheaply than it could alone.',
    fr: 'L’UE emprunte à son propre coût, bas, et le répercute : la nation emprunte moins cher qu’elle ne le pourrait seule.',
    es: 'La UE se endeuda a su propio bajo costo y lo traslada: la nación se endeuda más barato de lo que podría sola.',
  },
  'Syndicated loan': {
    en: 'It raises a sum too large for any one bank, with the risk spread across many.',
    fr: 'Il réunit une somme trop importante pour une seule banque, le risque étant réparti entre plusieurs.',
    es: 'Reúne una suma demasiado grande para un solo banco, con el riesgo repartido entre muchos.',
  },
  'Parametric insurance': {
    en: 'Money arrives in days, not months, when families and governments need it most.',
    fr: 'L’argent arrive en quelques jours, pas en mois, quand familles et gouvernements en ont le plus besoin.',
    es: 'El dinero llega en días, no en meses, cuando familias y gobiernos más lo necesitan.',
  },
  'Budget support': {
    en: 'It lets a nation lead its own plan, with one set of priorities instead of many separate donor projects.',
    fr: 'Il permet à une nation de conduire son propre plan, avec un seul ensemble de priorités plutôt qu’une multitude de projets de donateurs.',
    es: 'Permite a una nación dirigir su propio plan, con un solo conjunto de prioridades en lugar de muchos proyectos de donantes.',
  },
  'Private equity fund': {
    en: 'It brings patient capital and management help to companies that banks will not lend to.',
    fr: 'Il apporte des capitaux patients et un appui à la gestion à des entreprises auxquelles les banques ne prêtent pas.',
    es: 'Aporta capital paciente y apoyo en la gestión a empresas a las que los bancos no prestan.',
  },
  'Equity investment': {
    en: 'It gives a company capital it does not have to repay on a schedule, so it can grow.',
    fr: 'Il donne à une entreprise des capitaux qu’elle n’a pas à rembourser selon un échéancier, pour qu’elle puisse croître.',
    es: 'Da a una empresa capital que no tiene que devolver según un calendario, para que pueda crecer.',
  },
  'Panda bond': {
    en: 'It taps Chinese savings and can match debt to trade and investment paid in renminbi.',
    fr: 'Elle puise dans l’épargne chinoise et peut aligner la dette sur des échanges et investissements payés en renminbi.',
    es: 'Aprovecha el ahorro chino y puede ajustar la deuda al comercio y la inversión pagados en renminbi.',
  },
  'Currency hedge': {
    en: 'It lets a borrower take foreign money without the risk that a falling currency multiplies what it owes.',
    fr: 'Elle permet d’emprunter en devises sans risquer qu’une monnaie en baisse ne multiplie la dette.',
    es: 'Permite endeudarse en divisas sin el riesgo de que una moneda en caída multiplique lo que se debe.',
  },
  'Tokenised bond': {
    en: 'It can lower the cost of issuing and open bonds to more, and smaller, investors.',
    fr: 'Elle peut réduire le coût d’émission et ouvrir les obligations à des investisseurs plus nombreux et plus petits.',
    es: 'Puede reducir el costo de emisión y abrir los bonos a más inversores, y más pequeños.',
  },
  'Tokenised note': {
    en: 'It tests the new digital rails for debt at a size and a term that keep the risk small.',
    fr: 'Il teste les nouveaux circuits numériques de la dette à une taille et une durée qui limitent le risque.',
    es: 'Prueba los nuevos circuitos digitales de la deuda con un tamaño y un plazo que mantienen bajo el riesgo.',
  },
  'Social bond': {
    en: 'It draws investors who want to fund people’s basic needs, and the label commits the issuer to report on them.',
    fr: 'Elle attire les investisseurs qui veulent financer les besoins essentiels des personnes, et le label engage l’émetteur à en rendre compte.',
    es: 'Atrae a inversores que quieren financiar las necesidades básicas de las personas, y la etiqueta obliga al emisor a informar.',
  },
  'Biodiversity bond': {
    en: 'It gives nature a value investors can see, and a reason to keep it standing.',
    fr: 'Elle donne à la nature une valeur visible pour les investisseurs, et une raison de la préserver.',
    es: 'Da a la naturaleza un valor visible para los inversores, y una razón para conservarla.',
  },
  'Quasi-sovereign bond': {
    en: 'It funds state companies, such as power, rail or ports, without the debt sitting on the central budget.',
    fr: 'Elle finance les entreprises publiques, électricité, rail ou ports, sans que la dette pèse sur le budget central.',
    es: 'Financia empresas estatales, como electricidad, ferrocarril o puertos, sin que la deuda pese en el presupuesto central.',
  },
  'Securitisation': {
    en: 'It turns slow-paying loans into money that can be lent again, so more borrowers can be reached.',
    fr: 'Elle transforme des prêts lents à rembourser en fonds à reprêter, pour atteindre davantage d’emprunteurs.',
    es: 'Convierte préstamos de pago lento en dinero que se puede volver a prestar, para llegar a más prestatarios.',
  },
  'Climate fund grant': {
    en: 'It pays for climate work that markets will not, and often takes the first risk so others can follow.',
    fr: 'Il finance l’action climatique que les marchés ne financent pas, et prend souvent le premier risque pour que d’autres suivent.',
    es: 'Paga la acción climática que los mercados no financian, y a menudo asume el primer riesgo para que otros lo sigan.',
  },
  'EU growth facility': {
    en: 'It links money to reforms that bring a nation’s rules closer to the European Union’s.',
    fr: 'Elle lie les fonds à des réformes qui rapprochent les règles d’une nation de celles de l’Union européenne.',
    es: 'Vincula el dinero a reformas que acercan las normas de una nación a las de la Unión Europea.',
  },
  'Debt-for-development swap': {
    en: 'It turns old debt into new investment at home, in schools, health or climate.',
    fr: 'Il transforme une dette ancienne en nouvel investissement national, dans l’école, la santé ou le climat.',
    es: 'Convierte deuda antigua en nueva inversión nacional, en escuelas, salud o clima.',
  },
  'Municipal bond': {
    en: 'It lets a city build what its people need and repay over the long life of what it builds.',
    fr: 'Elle permet à une ville de bâtir ce dont ses habitants ont besoin et de rembourser sur la longue durée de vie des ouvrages.',
    es: 'Permite a una ciudad construir lo que su gente necesita y pagar a lo largo de la larga vida de lo construido.',
  },
  'Credit insurance': {
    en: 'It makes banks and exporters willing to deal with buyers in nations they would otherwise find too risky.',
    fr: 'Elle rend banques et exportateurs prêts à traiter avec des acheteurs de nations qu’ils jugeraient sinon trop risquées.',
    es: 'Hace que bancos y exportadores acepten tratar con compradores de naciones que de otro modo verían demasiado arriesgadas.',
  },
  'EU recovery funds': {
    en: 'They pay for a nation’s investment and reform plan, with each payment tied to progress.',
    fr: 'Ils financent le plan d’investissement et de réformes d’une nation, chaque versement étant lié aux progrès.',
    es: 'Pagan el plan de inversión y reformas de una nación, con cada pago ligado a los avances.',
  },
  'Pooled bond': {
    en: 'Sharing costs and risk lets small borrowers borrow more cheaply than they could alone.',
    fr: 'Partager coûts et risques permet aux petits emprunteurs d’emprunter moins cher qu’ils ne le pourraient seuls.',
    es: 'Compartir costos y riesgos permite a los pequeños prestatarios endeudarse más barato que solos.',
  },
  'Venture capital fund': {
    en: 'It backs new ideas and the firms that can create jobs, long before banks will lend to them.',
    fr: 'Il soutient des idées nouvelles et des entreprises capables de créer des emplois, bien avant que les banques ne leur prêtent.',
    es: 'Respalda ideas nuevas y empresas que pueden crear empleo, mucho antes de que los bancos les presten.',
  },
  'Debt-for-nature swap': {
    en: 'It cuts a nation’s debt and protects its nature in the same deal.',
    fr: 'Il réduit la dette d’une nation et protège sa nature dans une même opération.',
    es: 'Reduce la deuda de una nación y protege su naturaleza en una misma operación.',
  },
  'Transition bond': {
    en: 'It funds the cleaner future of industries that cannot go green overnight.',
    fr: 'Elle finance l’avenir plus propre d’industries qui ne peuvent pas devenir vertes du jour au lendemain.',
    es: 'Financia el futuro más limpio de industrias que no pueden volverse verdes de la noche a la mañana.',
  },
  'Currency swap': {
    en: 'It gives access to a currency when it is scarce, often between central banks in times of stress.',
    fr: 'Il donne accès à une devise quand elle se fait rare, souvent entre banques centrales en période de tension.',
    es: 'Da acceso a una divisa cuando escasea, a menudo entre bancos centrales en momentos de tensión.',
  },
};

// How an instrument works, in the chosen language, or null for an instrument outside the checked list.
export function howItWorks(instrument: string | null | undefined, lang: Lang): string | null {
  if (!instrument) return null;
  const x = HOW[instrument];
  return x ? x[lang] ?? x.en : null;
}
// Why an instrument is used, in the chosen language, or null for an instrument outside the checked list.
export function whyUsed(instrument: string | null | undefined, lang: Lang): string | null {
  if (!instrument) return null;
  const x = WHY[instrument];
  return x ? x[lang] ?? x.en : null;
}
export const INSTRUMENT_COUNT = Object.keys(HOW).length;
