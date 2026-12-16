import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { calculerDon, reglagesDepuis } from '../src/engine/donner';
import { A_CONFIRMER, A_FAIRE, DECISIONS, MANDATS, PROCHAIN_RENDEZ_VOUS, QUESTIONS_ABORDEES, REPONSES } from '../src/model/compteRendu';
import { questionsNotaire } from '../src/model/questionsNotaire';
import { defaultState, sampleSituation } from '../src/model/sample';
import { stateSchema } from '../src/persistence/schema';
import { computeBeneficiaryTax } from '../src/tax/succession';
import { donationMobiliere } from '../src/tax/donation';
import { DON_ACTUEL, SUCC_ANNONCE_2026, SUCC_FRERES_SOEURS } from '../src/tax/rules';
import { renameText } from '../src/ui/naming';
import { frac } from '../src/util/fraction';
import { euros as E } from '../src/util/money';

/** T28 — Compte rendu du rendez-vous chez le notaire du 16/12/2026. */
const textes = [PROCHAIN_RENDEZ_VOUS, ...DECISIONS, ...A_FAIRE, ...A_CONFIRMER, ...MANDATS.flatMap((m) => [m.titre, ...m.lignes.flat()]), ...REPONSES.flatMap((r) => [r.titre, ...r.points])];

describe('compte rendu du notaire', () => {
  let captured: Blob | null = null;
  beforeEach(() => {
    captured = null;
    localStorage.clear();
    URL.createObjectURL = vi.fn((b: Blob) => { captured = b; return 'blob:local'; }) as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    HTMLAnchorElement.prototype.click = vi.fn();
  });
  const bytesOf = (b: Blob) => new Promise<string>((res) => {
    const r = new FileReader();
    r.onload = () => res(Array.from(new Uint8Array(r.result as ArrayBuffer), (c) => String.fromCharCode(c)).join(''));
    r.readAsArrayBuffer(b);
  });

  /**
   * Calculs indépendants :
   *  - don de 70 000 € × 3,3 % = 2 310 € ;
   *  - 170 000 € au barème actuel : 375 + 500 + 1 250 + 3 500 + 5 000 + 20 000 × 14 % (2 800) = 13 425 ;
   *    moins les droits sur les premiers 75 000 € (375 + 500 + 1 250 + 1 750 = 3 875) = 9 550 € ;
   *  - méthode du notaire, 95 000 € depuis les tranches basses : 375 + 500 + 1 250 + 45 000 × 7 % (3 150) = 5 275 € ;
   *  - frères et sœurs : 12 459,42 × 20 % = 2 491,88 € ; 2 500 + 2 450,11 × 25 % = 3 112,53 € ;
   *  - prêt : 15 000 − 4 × 250 = 14 000 ; − 5 × 250 = 13 750.
   */
  it('montants cités = calculs de l’application', () => {
    const taxe = (p: typeof SUCC_ANNONCE_2026, autre: number) => computeBeneficiaryTax(p, { id: 'fils', partLogement: 0, partAutre: autre, rappel: 0, baseReserve: 0, abattementEligible: false }).droits;
    expect(donationMobiliere(DON_ACTUEL, E(70000))).toBe(E(2310));
    expect(taxe(SUCC_ANNONCE_2026, E(170000))).toBe(E(9550));
    expect(taxe({ ...SUCC_ANNONCE_2026, exonerationBeneficiaire: null }, E(95000))).toBe(E(5275));
    expect(taxe(SUCC_FRERES_SOEURS, 1_245_942)).toBe(249_188);
    expect(taxe(SUCC_FRERES_SOEURS, 1_495_011)).toBe(311_253);
    const sansDon = (maison: number) => calculerDon({ ...reglagesDepuis(sampleSituation()), maison: E(maison), epargne: E(170000), plus: 0, ans: 1 }, frac(2, 3), '2026-12-16')!.total;
    expect(sansDon(250000)).toEqual({ lo: E(40925), hi: E(40925) });
    expect(sansDon(300000)).toEqual({ lo: E(47675), hi: E(47675) });
  });

  it('prénoms insérés sans faute d’élision ni article en trop', () => {
    for (const x of textes) {
      const r = renameText(x, { pere: 'Marcel', fils: 'Olivier', filsPredecede: 'Pierre', petitFils: 'Arthur' });
      expect(r).not.toMatch(/(?:^|[\s(’])(?:que|de|le|du|au|un|son|Le) (?:Olivier|Arthur|le Marcel)|(?:le|du|au|un|son|Le) (?:Marcel|Pierre)|\bpère\b|fils survivant|petit-fils/);
    }
  });

  it('questions abordées : identifiants existants', () => {
    const ids = questionsNotaire({ repartition: 'x', assurance: '', assuranceExiste: true }).map((q) => q.id);
    for (const id of QUESTIONS_ABORDEES) expect(ids).toContain(id);
  });

  it('onglet lisible, notes mémorisées, PDF avec notes et prénoms sur demande', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.type(screen.getByLabelText('Prénom — Père'), 'Marcel');
    await user.click(screen.getByRole('tab', { name: 'Compte rendu du notaire' }));
    const doc = screen.getByRole('article', { name: 'Rendez-vous chez le notaire du 16/12/2026' });
    expect(within(doc).getByText('Mandat de Marcel')).toBeTruthy();
    await user.type(screen.getByLabelText(/Noms des proches qui signent/), 'Proche X');

    await user.click(screen.getByRole('button', { name: 'Créer le PDF du compte rendu' }));
    let pdf = await bytesOf(captured!);
    expect(pdf).toContain('(Mandat du p\\350re)');
    expect(pdf).toContain('Proche X');
    expect(pdf).not.toContain('Marcel');
    await user.click(screen.getByLabelText('Afficher les prénoms dans le PDF du compte rendu'));
    await user.click(screen.getByRole('button', { name: 'Créer le PDF du compte rendu' }));
    pdf = await bytesOf(captured!);
    expect(pdf).toContain('(Mandat de Marcel)');

    unmount();
    render(<App />);
    await user.click(screen.getByRole('tab', { name: 'Compte rendu du notaire' }));
    expect((screen.getByLabelText(/Noms des proches qui signent/) as HTMLTextAreaElement).value).toBe('Proche X');
  });

  it('anciennes données sans notes : toujours acceptées ; notes conservées par le schéma', () => {
    const p = stateSchema.safeParse({ ...defaultState(), notesRendezVous: 'x' });
    expect(p.success && p.data.notesRendezVous).toBe('x');
    expect(stateSchema.safeParse(defaultState()).success).toBe(true);
  });
});
