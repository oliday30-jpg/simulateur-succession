/**
 * Compte rendu du rendez-vous chez le notaire du 16/12/2026 (retranscription automatique, relue).
 * Le site est public : rôles anonymes uniquement, aucun nom de personne ; les noms utiles vont dans les notes locales.
 * Les prénoms sont mis à l'affichage (`renameText`) : écrire « le père », « le fils survivant », « le petit-fils »
 * et éviter « que le fils survivant », « son petit-fils », « un fils » (élision, article).
 */
export const DATE_RENDEZ_VOUS = '2026-12-16';

export interface Mandat { titre: string; lignes: [string, string][] }
export interface Rubrique { titre: string; points: string[] }

export const PROCHAIN_RENDEZ_VOUS = 'Mercredi 13 janvier 2027 à 17 h 30, chez le notaire, pour les deux mandats. Le père, le fils survivant et le petit-fils doivent être présents. La date peut être déplacée en prévenant à l’avance.';

export const DECISIONS: string[] = [
  'Deux mandats extrajudiciaires sont préparés : celui du père et celui du fils survivant.',
  'La maison n’est pas donnée pour le moment.',
  'Don d’argent : rien n’est décidé. Le père réfléchit au principe, au montant et à l’enregistrement. S’il donne, la préférence exprimée est un don enregistré à 3,3 %.',
  'Pas de « déclaration de préférence » pour désigner un administrateur : pour le notaire, elle ajouterait des frais sans utilité ici.',
];

export const MANDATS: Mandat[] = [
  {
    titre: 'Mandat du père',
    lignes: [
      ['Mandataire', 'Le fils survivant.'],
      ['Remplaçant', 'Le petit-fils, s’il est majeur. Il n’a aucun pouvoir tant que le mandataire principal peut agir. Pour prendre le relais, il devra prouver le décès ou l’incapacité de celui-ci (acte de décès, publication au Moniteur ou deux certificats médicaux).'],
      ['Prise d’effet', 'Tout de suite, sans certificat médical.'],
      ['Donations autorisées', 'Les mêmes que dans l’autre mandat : immeubles, avoirs bancaires, assurances vie.'],
      ['Au profit de', 'Le fils survivant, ou le petit-fils.'],
      ['Qui signe si le mandataire se donne à lui-même', 'Un proche choisi par le père. Il n’intervient que si le père n’a plus son discernement ; il n’a rien à signer maintenant.'],
    ],
  },
  {
    titre: 'Mandat du fils survivant',
    lignes: [
      ['Mandataire', 'Le petit-fils.'],
      ['Prise d’effet', 'Seulement lorsque deux médecins attestent l’incapacité.'],
      ['Donations autorisées', 'Immeubles en Belgique ou à l’étranger, avoirs auprès d’une banque en Europe, droits sur une assurance vie ; en pleine propriété ou en nue-propriété. Pas de cryptomonnaies.'],
      ['Au profit de', 'Le petit-fils, ou ses descendants.'],
      ['Qui signe si le mandataire se donne à lui-même', 'Plusieurs proches cités au rendez-vous. Si aucun n’est disponible, le juge de paix désigne quelqu’un.'],
    ],
  },
];

export const REPONSES: Rubrique[] = [
  {
    titre: 'Les mandats',
    points: [
      'Le mandat n’enlève aucun droit au père. Tant qu’il a son discernement, son mandataire doit le consulter.',
      'Le mandat ne le protège pas contre ce qu’il signerait lui-même : seul un juge peut décider une telle protection.',
      'Le mandataire a les pouvoirs habituels, mais il ne peut faire que les donations expressément autorisées.',
      'Celui qui donne le mandat peut le modifier ou le supprimer à tout moment. Une modification coûte autant qu’un nouveau mandat.',
      'Prix cité : environ 675 € pour un mandat sans déclaration de préférence. Ajouter un remplaçant ne coûte rien de plus.',
    ],
  },
  {
    titre: 'Donner la maison',
    points: [
      'Le père garderait l’usage de la maison et toute son épargne.',
      'S’il vit encore trois ans, la maison donnée n’augmente plus le taux d’impôt sur son épargne. S’il décède avant, le gain n’est pas évident, car la maison bénéficie déjà d’un taux réduit en succession.',
      'Ce taux réduit suppose que le père habite toujours la maison à son décès.',
      'Les honoraires dépendent de la valeur de la maison. Si le père paie les frais, ce n’est pas une donation supplémentaire.',
      'Le notaire ne conseille pas souvent de donner le logement familial. Ici, il voit tout de même une différence sensible entre donner quelque chose et ne rien faire.',
    ],
  },
  {
    titre: 'Donner de l’argent',
    points: [
      'Don enregistré : impôt de 3,3 %, puis l’argent est définitivement sorti de la succession, même en cas de décès rapide.',
      'Exemple cité : garder 100 000 € et donner 70 000 €. L’impôt serait de 2 310 €.',
      'Ce don peut se faire tard, même après une mauvaise nouvelle médicale. Il faut que le père puisse encore signer, ou que son mandat soit en place.',
      'Inconvénient : l’argent donné n’est plus disponible pour lui.',
    ],
  },
  {
    titre: 'Droits de succession',
    points: [
      'Sans donation, 40 000 à 47 000 € ont été cités. L’application donne 40 925 € pour une maison de 250 000 € et 47 675 € pour 300 000 €, avec 170 000 € d’épargne et un décès avant 2028.',
      'Réforme de 2028 : d’après une page mise à jour le 14/10/2026, 75 000 € seraient exonérés en ligne directe. C’est moins que prévu au départ et cela peut encore changer.',
      'Il n’est donc pas exact que l’impôt sur l’épargne baissera de moitié en 2028.',
    ],
  },
  {
    titre: 'Succession du fils prédécédé',
    points: [
      'La cohabitante légale n’a pas encore choisi. Selon le notaire, elle hésite entre accepter simplement et accepter sous bénéfice d’inventaire. Sa réponse est attendue au rendez-vous de vendredi (a priori le 18/12/2026).',
      'Si elle accepte, le père et le fils survivant n’ont pas de déclaration de succession à déposer.',
      'Si elle renonce, le père hérite d’un quart et le fils survivant de trois quarts. Ils devraient alors déposer la déclaration, assurances comprises.',
      'Délais : déclaration dans les 4 mois du décès (08/02/2027 selon le courrier du SPF Finances), paiement des droits dans les 6 mois (07/04/2027).',
      'La famille peut demander à voir le testament.',
    ],
  },
  {
    titre: 'Assurance groupe au profit du fils survivant',
    points: [
      'Le capital revient au fils survivant : c’est la clause du contrat qui compte, et le testament n’en parle pas.',
      'La retenue de 16,66 % est un impôt sur les revenus. Les droits de succession entre frères et sœurs s’y ajoutent, à partir de 20 %.',
      'Il reste à renvoyer le formulaire à l’organisme de pension.',
    ],
  },
  {
    titre: 'Prêt du père au fils prédécédé',
    points: [
      'Si la cohabitante légale accepte la succession, elle reprend le prêt aux mêmes conditions (250 € par mois). Aucun nouveau contrat n’est nécessaire.',
      'Un remboursement plus rapide est possible si le père et elle sont d’accord.',
      'Si elle accepte sous bénéfice d’inventaire, elle doit d’abord publier l’inventaire et laisser trois mois aux créanciers avant de rembourser.',
      'Cinq remboursements de 250 € ont été reçus, dont un après le décès. Il restait 14 000 € au décès ; il reste 13 750 € aujourd’hui.',
      'Les comptes de la succession sont encore bloqués, peut-être pour un mois.',
    ],
  },
];

export const A_FAIRE: string[] = [
  'Demander les projets des deux mandats et les relire avant le 13/01/2027 : remplaçant, prise d’effet, donations autorisées, vente de la maison, proches qui signent.',
  'Demander un prix écrit pour chaque mandat.',
  'Prévenir les proches choisis pour signer et préparer leurs coordonnées.',
  'Décider si le père fait un don d’argent, de quel montant, et s’il est enregistré.',
  'Renvoyer le formulaire à l’organisme de pension.',
  'Demander à voir le testament du fils prédécédé.',
  'Vérifier avant le 08/02/2027 que la cohabitante légale a accepté et que la déclaration de succession est déposée.',
  'Dans l’application, onglet « Situation et sources » : vérifier que cinq remboursements de 250 € sont notés (bouton « + remboursement de 250 € »).',
  'Dans l’application, onglet « Succession du fils prédécédé » : indiquer que l’assurance du fils survivant est soumise aux droits de succession (« Oui »).',
];

export const A_CONFIRMER: string[] = [
  'Prix d’un mandat : le montant est mal transcrit (« 675,203 euros »).',
  'Maison ou argent : la retranscription dit qu’une donation « immobilière » est plus avantageuse, mais l’argument donné (3,3 %, effet immédiat) est celui du don d’argent. Laquelle le notaire recommande-t-il ?',
  'Réforme de 2028 : pour 170 000 € sans maison, le notaire a calculé 5 275 € en reprenant les tranches les plus basses après l’exonération. L’application trouve 9 550 € en gardant les tranches actuelles au-dessus de 75 000 €. Quelle méthode sera appliquée ?',
  'Assurance du fils survivant : le notaire a parlé de 12 500 €, proche du montant net. Les droits seraient d’environ 2 492 € sur le net (12 459,42 €) et de 3 112,53 € sur le brut (14 950,11 €). Quelle base retenir ?',
  'Don d’argent non enregistré : le délai à survivre n’a pas été précisé. L’application retient cinq ans.',
  'Déclaration de succession en retard : le montant de l’amende est mal transcrit.',
  'Mandat du père : permet-il bien de vendre la maison ? Cela a été évoqué, sans être confirmé pour lui.',
  'Mandat du fils survivant : le père fait-il partie des proches qui peuvent signer ? La réponse n’est pas claire dans la retranscription.',
];

/** Questions de la liste (T26) abordées au rendez-vous, même si la réponse est partielle. */
export const QUESTIONS_ABORDEES: ReadonlySet<string> = new Set([
  'succession-mandat', 'donation-frais', 'donation-delai', 'donation-argent', 'fiscalite-logement', 'fiscalite-reforme',
  'assurance-formulaire', 'assurance-testament', 'assurance-droits', 'assurance-taxe',
]);
