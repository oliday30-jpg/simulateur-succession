/**
 * Liste courte de questions pour le notaire, triée par thème : succession du père, plus le contrat dont le fils
 * survivant est bénéficiaire. La succession du fils prédécédé n'y figure que là où elle touche la maison du père.
 * Rôles anonymes ; les prénoms sont mis à l'affichage (`renameText`). Éviter « que le fils survivant » (élision).
 */
export const THEMES_QUESTIONS = [
  { id: 'succession', titre: 'Succession du père' },
  { id: 'maison', titre: 'La maison : à qui elle appartient' },
  { id: 'valeur', titre: 'La valeur de la maison' },
  { id: 'donation', titre: 'Donation' },
  { id: 'vente', titre: 'Vente de la maison' },
  { id: 'fiscalite', titre: 'Fiscalité : droits de succession' },
  { id: 'epargne', titre: 'Comptes et épargne du père' },
  { id: 'assurance', titre: 'Assurance groupe au profit du fils survivant (formulaire à renvoyer)' },
  { id: 'autres', titre: 'Autres questions' },
] as const;

export type ThemeQuestion = (typeof THEMES_QUESTIONS)[number]['id'];
export const THEME_IDS = THEMES_QUESTIONS.map((t) => t.id) as [ThemeQuestion, ...ThemeQuestion[]];

export interface QuestionNotaire { id: string; theme: ThemeQuestion; texte: string }
/** Choix de l'utilisateur : questions retirées du PDF et questions ajoutées. Absent = tout est coché. */
export interface ChoixQuestions { decochees: string[]; ajoutees: QuestionNotaire[] }
export const choixVide = (): ChoixQuestions => ({ decochees: [], ajoutees: [] });

/** `repartition` : qui possède quoi (phrase) ; `assurance` : montant du contrat, vide si inconnu. Contrat inexistant → thème omis. */
export function questionsNotaire(o: { repartition: string; assurance: string; assuranceExiste: boolean }): QuestionNotaire[] {
  const q = (theme: ThemeQuestion, liste: [string, string][]): QuestionNotaire[] => liste.map(([id, texte]) => ({ id: `${theme}-${id}`, theme, texte }));
  return [
    ...q('succession', [
      ['heritiers', 'Si rien n’est fait, qui hérite du père ? Le fils survivant est-il le seul héritier légal si le fils prédécédé n’a pas laissé de descendant ?'],
      ['cohabitante', 'La cohabitante légale du fils prédécédé a-t-elle un droit quelconque dans la succession du père ?'],
      ['testament', 'Un testament du père est-il utile ? De quelle part peut-il disposer librement ?'],
      ['petit-fils', 'Un legs au petit-fils est-il intéressant ? Quels droits paierait-il, et qui peut les prendre en charge ?'],
      ['mandat', 'Si le père ne peut plus décider seul un jour, faut-il prévoir un mandat de protection extrajudiciaire ? Peut-il couvrir la vente de la maison et les donations ?'],
      ['declaration', 'Au décès du père : quel est le délai pour la déclaration de succession, quels documents préparer, et quels seront les frais de notaire ?'],
    ]),
    ...q('maison', [
      ['titres', `La répartition actuelle est-elle bien la suivante : ${o.repartition} ?`],
      ['reduction', 'Cette répartition suppose une réduction de la donation entre époux après le décès de la mère en 2005. Le cadastre la reprend déjà : est-ce suffisant, ou faut-il retrouver la déclaration de succession enregistrée ?'],
      ['sixieme', 'À qui revient le 1/6 en nue-propriété du fils prédécédé ? Son nouveau titulaire doit-il donner son accord pour vendre la maison ou la donner ?'],
      ['rachat', 'Le père ou le fils survivant peut-il racheter ce 1/6 ? À quel prix, et avec quels droits et frais ?'],
      ['usufruit', 'Au décès du père, son usufruit sur 1/3 de la maison s’éteint-il sans droits ni frais ?'],
      ['depart', 'Si le père part en maison de repos, conserve-t-il son usufruit ? La maison peut-elle être louée, et qui paie les gros travaux ?'],
    ]),
    ...q('valeur', [
      ['estimation', 'Qui doit estimer la maison : un expert, un agent immobilier ou le notaire ? À quel coût, et combien de temps l’estimation reste-t-elle utilisable ?'],
      ['controle', 'Quelle valeur faut-il déclarer pour une donation ou une succession ? Que se passe-t-il si l’administration la juge trop basse ?'],
      ['decote', 'Une part en indivision ou en nue-propriété vaut-elle moins que sa fraction du prix total ? Cette différence est-elle admise fiscalement ?'],
    ]),
    ...q('donation', [
      ['principe', 'Le père peut-il donner ses 2/3 de la maison au fils survivant en gardant l’usufruit ? Est-ce plus avantageux que de ne rien faire ?'],
      ['base', 'Dans ce cas, les droits de donation se calculent-ils sur la pleine propriété ou seulement sur la nue-propriété donnée ?'],
      ['frais', 'Quel serait le coût total (droits, honoraires, frais d’acte) ? Si le père paie ces frais à la place du donataire, est-ce une donation supplémentaire taxée ?'],
      ['delai', 'Si le père décède peu après une donation de la maison, celle-ci augmente-t-elle les droits de succession ? Pendant combien de temps ?'],
      ['etapes', 'Donner la maison en plusieurs fois réduit-il les droits ? Quel délai faut-il laisser entre deux donations ?'],
      ['protection', 'Quelles clauses protègent le père : retour du bien si le donataire décède avant lui, interdiction de vendre sans son accord, charge d’aide ou de soins ?'],
      ['argent', 'Pour un don d’argent, vaut-il mieux l’enregistrer tout de suite ou non ? Quel est le taux, quel est le risque en cas de décès dans les années suivantes, et quelles preuves garder ?'],
      ['petit-fils', 'Le père peut-il aussi donner directement au petit-fils ? Avec quels droits ?'],
    ]),
    ...q('vente', [
      ['signatures', 'Qui doit signer pour vendre la maison ? Que faire si un copropriétaire refuse ?'],
      ['partage', 'Comment le prix est-il partagé entre l’usufruit du père et les parts en nue-propriété ? Quel barème d’âge utilisez-vous ?'],
      ['report', 'Au lieu de partager le prix, le père peut-il garder l’usufruit sur l’argent de la vente ? Avec quelles conséquences à son décès ?'],
      ['cout', 'Quels frais restent à charge des vendeurs ? Une taxe sur la plus-value est-elle possible ?'],
      ['ordre', 'Vaut-il mieux vendre puis donner l’argent, ou donner la maison puis la vendre ? Que changent ces deux ordres pour les droits ?'],
      ['au-fils', 'Le père peut-il vendre sa part au fils survivant en gardant l’usufruit ? L’administration risque-t-elle de la taxer quand même au décès ?'],
    ]),
    ...q('fiscalite', [
      ['estimation', 'Pouvez-vous estimer les droits de succession si le père décédait aujourd’hui, sans donation ni vente ?'],
      ['logement', 'Le taux réduit pour le logement familial s’applique-t-il au fils survivant ? Est-il perdu si le père déménage ou part en maison de repos ?'],
      ['exemption', 'Quelle partie de l’héritage est exemptée de droits, et à quelles conditions ?'],
      ['reforme', 'Que changera la réforme wallonne des droits de succession pour un décès à partir du 1er janvier 2028 ? Faut-il attendre avant de donner ou de vendre ?'],
      ['deductions', 'Quelles dettes et quels frais peut-on déduire (frais funéraires, factures, travaux) ?'],
      ['paiement', 'Dans quel délai faut-il payer les droits ? Un étalement est-il possible si l’argent est bloqué dans la maison ?'],
    ]),
    ...q('epargne', [
      ['reserve', 'Combien le père devrait-il garder pour vivre et payer une maison de repos avant de donner quoi que ce soit ?'],
      ['mere', 'Le père a gardé l’usage des comptes et titres de la mère depuis 2005. Une part de cet argent revient-elle aux fils à son décès, et peut-elle être déduite de sa succession ?'],
      ['blocage', 'Au décès, les comptes du père seront-ils bloqués ? Comment payer les frais funéraires et les factures en attendant ?'],
    ]),
    ...(o.assuranceExiste ? q('assurance', [
      ['formulaire', `L’organisme de pension demande au fils survivant de renvoyer un formulaire de choix pour toucher le capital${o.assurance ? ` (${o.assurance} brut)` : ''}. Peut-il le renvoyer maintenant, ou doit-il attendre ? À quoi s’engage-t-il en le signant ?`],
      ['prenom', 'Le courrier se trompe sur le prénom du fils prédécédé. Faut-il obtenir une correction écrite avant de répondre ?'],
      ['testament', 'Le testament du fils prédécédé peut-il attribuer ce capital à une autre personne, alors que l’organisme désigne le fils survivant comme seul bénéficiaire ? Si oui, devrait-il rembourser un capital déjà versé ?'],
      ['droits', 'Ce capital est-il soumis aux droits de succession, au tarif entre frères et sœurs ? Le calcul se fait-il sur le montant brut ou sur le net versé ?'],
      ['taxe', 'La taxe unique de 16,66 % déjà retenue est-elle définitive ? À combien s’élèveront les additionnels communaux annoncés ?'],
      ['renoncer', 'Le fils survivant peut-il renoncer à ce capital ? Dans quel délai, et à qui irait-il ?'],
      ['effet', 'Recevoir ce capital a-t-il un effet sur la future succession du père ?'],
    ]) : []),
  ];
}
