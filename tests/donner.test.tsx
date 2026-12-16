import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { calculerDon, donMaximum, partDuPere, reglagesDepuis, type Reglages } from '../src/engine/donner';
import { simulate } from '../src/engine/simulate';
import { defaultState, mkDonBancaire, mkDonationPartPere, sampleSituation, TEMPLATES } from '../src/model/sample';
import { DonnerTab, duree } from '../src/ui/DonnerTab';
import { euros as E } from '../src/util/money';
import { frac } from '../src/util/fraction';

const ACTE = '2026-12-16';
const base: Reglages = { maison: E(250000), epargne: E(170000), pension: E(1500), don: 0, plus: 0, ans: 0, donMaison: false, logement: true, bareme: 'decret2024' };
const calc = (p: Partial<Reglages>) => calculerDon({ ...base, ...p }, frac(2, 3), ACTE)!;

describe('Donner ou garder — calcul', () => {
  it('don de 100 000 €, décès immédiat : 3 300 + 17 131', () => {
    // Logement 166 666,67 : 250 + 500 + 116 666,67×5 % = 6 583,33. Reste 170 000 − 103 300 = 66 700, placé de 166 666,67 à 233 366,67 :
    // 33 333,33×14 % + 33 366,67×18 % = 4 666,67 + 6 006,00 = 10 672,67. Total 17 256 − 125 (12 500 × 1 %) = 17 131
    const r = calc({ don: E(100000) });
    expect(r.droitsDon).toBe(E(3300));
    expect(r.deces).toEqual({ lo: E(17131), hi: E(17131) });
    expect(r.total.hi).toBe(E(20431));
  });
  it('1 000 € de plus par mois pendant 5 ans, sans don : barème voté pour 2028', () => {
    // Reste 110 000. Logement 6 583,33 ; reste placé de 166 666,67 à 276 666,67 : 33 333,33×7 % + 50 000×9 % + 26 666,67×12 % = 10 033,33
    // − 25 000×1 % = −250 → 16 366,67 (exact : 16 366,6666…)
    const r = calc({ plus: E(1000), ans: 5 });
    expect(r.profil.id).toBe('WAL-SUCC-2028-DECRET');
    expect(r.reste).toBe(E(110000));
    expect(r.mois).toBe(170);
    expect(Math.abs(r.deces.hi - E(16366.67))).toBeLessThanOrEqual(1);
  });
  it('épargne épuisée : le manque est signalé, jamais de solde négatif', () => {
    // 66 700 − 96 × 1 000 = −29 300 ; 66 mois entiers couverts
    const r = calc({ don: E(100000), plus: E(1000), ans: 8 });
    expect([r.reste, r.manque, r.mois]).toEqual([0, E(29300), 66]);
  });
  it('bascule de barème selon la date du décès', () => {
    expect(calc({ ans: 1 }).profil.id).toBe('WAL-SUCC-ACTUEL');
    expect(calc({ ans: 2 }).profil.id).toBe('WAL-SUCC-2028-DECRET');
    expect(calc({ ans: 2, bareme: 'constant2026' }).profil.statut).toBe('contrefactuel');
  });
  it('don de la maison : fourchette jusqu’à l’anniversaire de 3 ans, plus ensuite', () => {
    const r = calc({ donMaison: true });
    expect(r.droitsMaison).toBe(E(6000)); // 150 000×3 % + 16 666,67×9 %
    expect(r.deces.hi).toBeGreaterThan(r.deces.lo);
    expect(calc({ donMaison: true, ans: 3 }).deces.hi).toBeGreaterThan(calc({ donMaison: true, ans: 3 }).deces.lo);
    const r4 = calc({ donMaison: true, ans: 4 });
    expect(r4.deces.hi).toBe(r4.deces.lo);
  });
  it('même résultat que le moteur principal', () => {
    const s = sampleSituation();
    s.house.valeurHypothese.cents = E(250000);
    const ref = TEMPLATES.find((t) => t.id === 'reference')!.build();
    for (const don of [0, 50000, 120000]) for (const donMaison of [false, true]) for (const ans of [0, 2]) {
      const events = [...(don ? [mkDonBancaire(don, true, 'fils', ACTE)] : []), ...(donMaison ? [{ ...mkDonationPartPere(ACTE), order: 1 }] : [])];
      const sim = simulate(s, { ...ref, deathDate: ans ? '2028-12-16' : ACTE, rulesMode: 'decret2024', events }).totals;
      const r = calc({ don: E(don), donMaison, ans });
      expect(r.droitsDon + r.droitsMaison).toBe(sim.fiscalToday.value);
      expect(r.deces).toEqual({ lo: sim.fiscalDeath.value ?? sim.fiscalDeath.lo, hi: sim.fiscalDeath.value ?? sim.fiscalDeath.hi });
    }
  });
  it('don plafonné pour laisser de quoi payer l’impôt ; valeur inconnue : pas de résultat', () => {
    const max = donMaximum(E(170000), ACTE); // 170 000 / 1,033 = 164 569,21
    expect(max).toBe(E(164569.21));
    expect(calc({ don: E(170000) }).depart).toBeGreaterThanOrEqual(0);
    expect(calculerDon({ ...base, maison: null }, frac(2, 3), ACTE)).toBeNull();
  });
  it('réglages repris de la situation, sans don par défaut, pension inconnue ≠ 0', () => {
    const s = sampleSituation();
    expect(partDuPere(s)).toEqual(frac(2, 3));
    expect(reglagesDepuis(s)).toMatchObject({ maison: E(300000), epargne: E(170000), pension: null, don: 0 });
  });
  it('durées en clair', () => {
    expect([0, 1, 12, 66, 170].map(duree)).toEqual(['moins d’un mois', '1 mois', '1 an', '5 ans et 6 mois', '14 ans et 2 mois']);
  });
});

describe('Donner ou garder — onglet', () => {
  it('décès dès 2028 : le total au barème actuel est rappelé ; absent avant 2028', () => {
    // Sans don ni dépense, maison 250 000 : logement 6 583,33 + 170 000 placé de 166 666,67 à 336 666,67
    // (4 666,67 + 9 000 + 20 800 = 34 466,67) − 125 = 40 925 → 40 900 ; avec 100 000 donnés : 20 431 → 20 400
    const vue = (ans: number, don: number) => render(<DonnerTab s={sampleSituation()} essai={{ maison: E(250000), plus: 0, ans, don: E(don) }} setEssai={() => {}} aujourdhui={ACTE} />);
    const a = vue(5, 100000);
    expect(screen.getByTestId('dg-impots').textContent!.replace(/\s/g, ' ')).toContain('23 600 €');
    const t = screen.getByTestId('dg-actuel').textContent!.replace(/\s/g, ' ');
    expect(t).toContain('40 900 € sans rien donner');
    expect(t).toContain('20 400 € avec mon choix');
    a.unmount();
    vue(1, 0);
    expect(screen.queryByTestId('dg-actuel')).toBeNull();
  });
  it('choisir un don met à jour le reste ; l’essai survit au changement d’onglet et ne touche pas à la situation', async () => {
    const user = userEvent.setup();
    render(<App initial={defaultState()} />);
    await user.click(screen.getByRole('tab', { name: 'Donner ou garder ?' }));
    const txt = () => screen.getByTestId('dg-reste').textContent!.replace(/\s/g, ' ');
    expect(txt()).toContain('110 000 €');
    expect(screen.queryByText('Avec mon choix')).toBeNull();
    await user.click(screen.getByRole('button', { name: /^100.000/ }));
    expect(txt()).toContain('6 700 €');
    expect(txt()).toContain('5 ans et 6 mois');
    expect(within(screen.getByTestId('dg-impots')).getByText('Avec mon choix')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Ce que je dépense en plus de ma pension, par mois'), { target: { value: '2 000' } });
    expect(txt()).toContain('Mon épargne est vide après 2 ans et 9 mois');
    await user.click(screen.getByRole('tab', { name: 'Situation et sources' }));
    await user.click(screen.getByRole('tab', { name: 'Donner ou garder ?' }));
    expect(txt()).toContain('2 ans et 9 mois');
    await user.click(screen.getByRole('button', { name: 'Revenir aux montants de départ' }));
    expect(txt()).toContain('110 000 €');
  });
});
