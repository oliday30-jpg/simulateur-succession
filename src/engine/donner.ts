import type { Cents } from '../util/money';
import { addYears, withinYears, type ISODate } from '../util/dates';
import { mulCents, sum, type Frac } from '../util/fraction';
import type { RulesMode, Situation } from '../model/types';
import { resolveDonation, resolveSuccession, type SuccessionProfile } from '../tax/rules';
import { donationImmobiliere, donationMobiliere } from '../tax/donation';
import { computeBeneficiaryTax } from '../tax/succession';
import { houseValueOf } from './simulate';

/**
 * Calculateur simple « Donner ou garder ? » : le père donne (ou non) une partie de son épargne au fils survivant,
 * puis vit avec sa pension et, si nécessaire, un supplément mensuel payé par l'épargne restante.
 * Même règles et mêmes fonctions fiscales que le moteur principal ; un seul héritier supposé (le fils survivant).
 */
export type ModeBareme = Extract<RulesMode, 'decret2024' | 'constant2026' | 'annonce2026'>;

export interface Reglages {
  /** Valeur de la maison entière ; null = non renseignée. */
  maison: Cents | null;
  epargne: Cents | null;
  pension: Cents | null;
  don: Cents;
  /** Dépenses mensuelles au-delà de la pension, payées par l'épargne. */
  plus: Cents;
  /** Nombre d'années entre le don et le décès supposé. */
  ans: number;
  /** Donne aussi sa part de la maison, usufruit réservé. */
  donMaison: boolean;
  logement: boolean;
  /** decret2024 = barème en vigueur jusqu'à fin 2027, puis barème voté pour 2028. */
  bareme: ModeBareme;
}

export const partDuPere = (s: Situation): Frac => sum(s.house.lots.filter((l) => l.pp === 'pere').map((l) => l.share));

/** Réglages de départ repris de l'onglet Situation ; aucun don par défaut (choix neutre). */
export function reglagesDepuis(s: Situation): Reglages {
  const avoirs = s.postes.filter((p) => p.liquide && p.payePar === 'pere' && ['compte', 'titres', 'autre_avoir'].includes(p.kind));
  return {
    maison: houseValueOf(s).cents,
    epargne: avoirs.length === 0 || avoirs.some((p) => p.value.cents === null) ? null : avoirs.reduce((a, p) => a + p.value.cents!, 0),
    pension: s.budget.pensionMensuelle.cents,
    don: 0, plus: 100000, ans: 5, donMaison: false,
    logement: s.house.logementEligibilite !== 'non_eligible',
    bareme: 'decret2024',
  };
}

export interface ResultatDon {
  don: Cents;
  droitsDon: Cents;
  droitsMaison: Cents;
  /** Épargne juste après le don et son impôt. */
  depart: Cents;
  /** Épargne au décès supposé. */
  reste: Cents;
  /** Dépenses que l'épargne n'a pas pu couvrir. */
  manque: Cents;
  /** Nombre entier de mois couverts ; null = sans limite (aucun supplément). */
  mois: number | null;
  deces: { lo: Cents; hi: Cents };
  total: { lo: Cents; hi: Cents };
  profil: SuccessionProfile;
}

/** Don le plus élevé possible, impôt de 3,3 % compris dans l'épargne. */
export function donMaximum(epargne: Cents, acte: ISODate): Cents {
  const p = resolveDonation(acte, 'auto').profile;
  let d = Math.floor((epargne * 10000) / (10000 + p.mobilierBp));
  while (d > 0 && d + donationMobiliere(p, d) > epargne) d--;
  return d;
}

export function calculerDon(r: Reglages, part: Frac, acte: ISODate): ResultatDon | null {
  if (r.maison === null || r.epargne === null) return null;
  const deces = addYears(acte, r.ans).date;
  const res = resolveSuccession(deces, r.bareme);
  if (!res.ok) return null;
  const profil = res.profile;
  const pDon = resolveDonation(acte, 'auto').profile;

  const base = mulCents(r.maison, part);
  const don = Math.min(r.don, donMaximum(r.epargne, acte));
  const droitsDon = donationMobiliere(pDon, don);
  const droitsMaison = r.donMaison ? donationImmobiliere(pDon, base).droits : 0;
  const depart = r.epargne - don - droitsDon;
  const besoin = r.plus * 12 * r.ans;
  const reste = Math.max(0, depart - besoin);

  const taxe = (partLogement: Cents, partAutre: Cents, baseReserve: Cents) => {
    const t = computeBeneficiaryTax(profil, { id: 'fils', partLogement, partAutre, rappel: 0, baseReserve, abattementEligible: true });
    return t.droits ?? t.avantAbattement;
  };
  let lo: Cents, hi: Cents;
  if (r.donMaison) {
    // Réserve de progressivité non vérifiée : fourchette sans / avec, comme dans le moteur principal.
    lo = hi = taxe(0, reste, 0);
    if (withinYears(acte, deces, profil.reserveProgressivite.ans).status !== 'hors_delai') hi = Math.max(lo, taxe(0, reste, base));
  } else lo = hi = r.logement ? taxe(base, reste, 0) : taxe(0, base + reste, 0);

  const maintenant = droitsDon + droitsMaison;
  return {
    don, droitsDon, droitsMaison, depart, reste, manque: Math.max(0, besoin - depart),
    mois: r.plus > 0 ? Math.floor(depart / r.plus) : null,
    deces: { lo, hi }, total: { lo: maintenant + lo, hi: maintenant + hi }, profil,
  };
}
