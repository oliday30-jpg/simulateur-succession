import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { defaultState } from '../src/model/sample';
import { questionsNotaire } from '../src/model/questionsNotaire';
import { stateSchema } from '../src/persistence/schema';
import { renameText } from '../src/ui/naming';

/** T26 — « Mes questions » : choix par thème, questions ajoutées, PDF limité aux questions cochées. */
describe('Mes questions pour le rendez-vous', () => {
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
  const ouvrir = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('tab', { name: 'Questions pour le notaire' }));
    return screen.getByRole('region', { name: 'Mes questions pour le rendez-vous' });
  };
  const theme = (bloc: HTMLElement, titre: RegExp) => within(bloc).getByText(titre, { selector: 'summary' }).closest('details')!;

  it('question décochée et thème décoché absents du PDF ; question ajoutée présente ; prénoms sur demande', async () => {
    const user = userEvent.setup();
    render(<App initial={defaultState()} />);
    await user.type(screen.getByLabelText('Prénom — Père'), 'Marcel');
    const bloc = await ouvrir(user);
    await user.click(within(bloc).getByLabelText(/mandat de protection extrajudiciaire/));
    await user.click(within(theme(bloc, /^Vente de la maison/)).getByRole('button', { name: 'Tout décocher' }));
    expect(theme(bloc, /^Vente de la maison \(0 sur 6\)/)).toBeTruthy();
    await user.type(within(bloc).getByLabelText('Votre question'), 'Question personnelle');
    await user.selectOptions(within(bloc).getByLabelText('Sujet'), 'donation');
    await user.click(within(bloc).getByRole('button', { name: 'Ajouter la question' }));

    await user.click(within(bloc).getByRole('button', { name: /^Créer le PDF de mes questions/ }));
    let pdf = await bytesOf(captured!);
    expect(pdf).toContain('Question personnelle');
    expect(pdf).toContain('(Donation)');
    expect(pdf).not.toContain('extrajudiciaire');
    expect(pdf).not.toContain('(Vente de la maison)');
    expect(pdf).not.toContain('Marcel');
    expect(pdf).not.toContain('Votre question');

    await user.click(within(bloc).getByLabelText('Afficher les prénoms dans le PDF de mes questions'));
    await user.click(within(bloc).getByRole('button', { name: /^Créer le PDF de mes questions/ }));
    pdf = await bytesOf(captured!);
    expect(pdf).toContain('(Succession de Marcel)');

    await user.click(within(bloc).getByRole('button', { name: 'Supprimer la question : Question personnelle' }));
    expect(within(bloc).queryByText('Question personnelle')).toBeNull();
  });

  it('choix mémorisés et repris à la réouverture', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    let bloc = await ouvrir(user);
    await user.click(within(bloc).getByLabelText(/mandat de protection extrajudiciaire/));
    await user.type(within(bloc).getByLabelText('Votre question'), 'À garder');
    await user.click(within(bloc).getByRole('button', { name: 'Ajouter la question' }));
    unmount();
    render(<App />);
    bloc = await ouvrir(user);
    expect((within(bloc).getByLabelText(/mandat de protection extrajudiciaire/) as HTMLInputElement).checked).toBe(false);
    expect((within(bloc).getByLabelText('À garder') as HTMLInputElement).checked).toBe(true);
  });

  it('anciennes données sans choix de questions : toujours acceptées', () => {
    const p = stateSchema.safeParse(defaultState());
    expect(p.success && p.data.questionsNotaire).toBe(undefined);
  });

  it('identifiants uniques ; prénoms insérés sans faute d’élision ; contrat inexistant → thème omis', () => {
    const qs = questionsNotaire({ repartition: 'x', assurance: '', assuranceExiste: true });
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
    for (const q of qs) expect(renameText(q.texte, { pere: 'Marcel', fils: 'Olivier', filsPredecede: 'Pierre' })).not.toMatch(/\b(?:que|de|le|du|au) (?:Olivier|le Marcel)|père|fils survivant/);
    expect(questionsNotaire({ repartition: 'x', assurance: '', assuranceExiste: false }).some((q) => q.theme === 'assurance')).toBe(false);
  });
});
