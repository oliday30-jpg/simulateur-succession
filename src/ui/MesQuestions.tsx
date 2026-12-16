import { useContext, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { AppState } from '../model/types';
import { choixVide, questionsNotaire, THEMES_QUESTIONS, type ChoixQuestions, type ThemeQuestion } from '../model/questionsNotaire';
import { DATE_RENDEZ_VOUS, QUESTIONS_ABORDEES } from '../model/compteRendu';
import { newId } from '../model/sample';
import { summarize } from '../domain/rights';
import { formatFrac } from '../util/fraction';
import { formatEUR } from '../util/money';
import { formatDate, localToday } from '../util/dates';
import { shareOrDownload } from '../persistence/io';
import { elementToPdf } from '../print/domToPdf';
import { NamesContext, T, useT, useWho } from './display';
import { CheckField } from './fields';

interface Props { state: AppState; update: (fn: (s: AppState) => void) => void; showNames: boolean; setShowNames: (v: boolean) => void }

/** Choix des questions par thème, ajout de questions personnelles et PDF ne contenant que les questions cochées. */
export function MesQuestions({ state, update, showNames, setShowNames }: Props) {
  const ctx = useContext(NamesContext);
  const t = useT();
  const liste = useListe(state);
  const choix = state.questionsNotaire ?? choixVide();
  const [texte, setTexte] = useState('');
  const [theme, setTheme] = useState<ThemeQuestion>('succession');
  const [msg, setMsg] = useState<string | null>(null);
  const docRef = useRef<HTMLElement>(null);
  const idTexte = useId();
  const idTheme = useId();

  const modifier = (fn: (c: ChoixQuestions) => void) => update((s) => { s.questionsNotaire ??= choixVide(); fn(s.questionsNotaire); });
  const cocher = (ids: string[], oui: boolean) => modifier((c) => {
    c.decochees = c.decochees.filter((x) => !ids.includes(x));
    if (!oui) c.decochees.push(...ids);
  });
  const cochee = (id: string) => !choix.decochees.includes(id);
  const nb = liste.filter((q) => cochee(q.id)).length;

  const ajouter = () => {
    const x = texte.trim();
    if (!x) return;
    modifier((c) => { c.ajoutees.push({ id: newId('Q'), theme, texte: x }); });
    setTexte('');
  };
  // Partage sans attente préalable : l'activation utilisateur est conservée sur iOS.
  const creerPdf = async () => {
    flushSync(() => setMsg(null));
    if (!docRef.current) return;
    const bytes = elementToPdf(docRef.current, 'Questions pour le notaire');
    const how = await shareOrDownload(`questions-notaire-${localToday()}.pdf`, bytes, 'application/pdf');
    setMsg(how === 'annule' ? null : how === 'partage' ? 'PDF transmis à la feuille de partage.' : 'PDF téléchargé.');
  };

  return (
    <section className="card no-print" aria-labelledby="h-mes-questions">
      <h2 id="h-mes-questions">Mes questions pour le rendez-vous</h2>
      <p>Cochez les questions à poser, ajoutez les vôtres, puis créez le PDF : il ne contient que les questions cochées, triées par sujet.</p>

      {THEMES_QUESTIONS.map((th) => {
        const qs = liste.filter((q) => q.theme === th.id);
        if (!qs.length) return null;
        const n = qs.filter((q) => cochee(q.id)).length;
        return (
          <details key={th.id} className="q-theme">
            <summary>{t(th.titre)} ({n} sur {qs.length})</summary>
            <div className="row">
              <button type="button" className="chip" onClick={() => cocher(qs.map((q) => q.id), true)}>Tout cocher</button>
              <button type="button" className="chip" onClick={() => cocher(qs.map((q) => q.id), false)}>Tout décocher</button>
            </div>
            <ul className="q-liste">
              {qs.map((q) => (
                <li key={q.id}>
                  <label><input type="checkbox" checked={cochee(q.id)} onChange={(e) => cocher([q.id], e.target.checked)} /> <span>{q.perso ? q.texte : t(q.texte)}{QUESTIONS_ABORDEES.has(q.id) && <small className="block muted">Abordée le {formatDate(DATE_RENDEZ_VOUS)} : voir « Compte rendu du notaire ».</small>}</span></label>
                  {q.perso && <button type="button" className="link" aria-label={`Supprimer la question : ${q.texte}`} onClick={() => modifier((c) => { c.ajoutees = c.ajoutees.filter((x) => x.id !== q.id); c.decochees = c.decochees.filter((x) => x !== q.id); })}>Supprimer</button>}
                </li>
              ))}
            </ul>
          </details>
        );
      })}

      <h3>Ajouter une question</h3>
      <div className="q-ajout">
        <label htmlFor={idTexte}>Votre question</label>
        <textarea id={idTexte} rows={3} maxLength={1000} value={texte} onChange={(e) => setTexte(e.target.value)} />
        <label htmlFor={idTheme}>Sujet</label>
        <select id={idTheme} value={theme} onChange={(e) => setTheme(e.target.value as ThemeQuestion)}>
          {THEMES_QUESTIONS.map((th) => <option key={th.id} value={th.id}>{t(th.titre)}</option>)}
        </select>
        <button type="button" disabled={!texte.trim()} onClick={ajouter}>Ajouter la question</button>
        <p className="small">Vos questions sont gardées sur cet appareil et reprises telles quelles dans le PDF et dans l’export JSON : un prénom que vous y écrivez y apparaîtra.</p>
      </div>

      <CheckField label="Afficher les prénoms dans le PDF de mes questions" checked={showNames} onChange={setShowNames} />
      <div className="row">
        <button type="button" disabled={nb === 0} onClick={() => void creerPdf()}>Créer le PDF de mes questions ({nb})</button>
      </div>
      {msg && <p className="small" role="status">{msg}</p>}

      <details>
        <summary>Aperçu du PDF</summary>
        <NamesContext.Provider value={{ names: ctx.names, show: ctx.show && showNames }}>
          <DocumentQuestions state={state} docRef={docRef} />
        </NamesContext.Provider>
      </details>
    </section>
  );
}

/** Questions de l'application puis questions ajoutées. */
function useListe(state: AppState) {
  const who = useWho();
  const { house, succFilsPredecede: sfp } = state.situation;
  const repartition = summarize(house.lots).map((h) => `${who(h.holder)} ${[
    h.pp.n ? `${formatFrac(h.pp)} en pleine propriété` : '', h.np.n ? `${formatFrac(h.np)} en nue-propriété` : '', h.us.n ? `usufruit sur ${formatFrac(h.us)}` : '',
  ].filter(Boolean).join(' + ')}`).join(' ; ');
  return [
    ...questionsNotaire({
      repartition, assuranceExiste: sfp.assuranceFilsExiste !== 'non',
      assurance: sfp.assuranceFils.cents === null ? '' : formatEUR(sfp.assuranceFils.cents),
    }).map((q) => ({ ...q, perso: false })),
    ...(state.questionsNotaire?.ajoutees ?? []).map((q) => ({ ...q, perso: true })),
  ];
}

function DocumentQuestions({ state, docRef }: { state: AppState; docRef: React.RefObject<HTMLElement> }) {
  const t = useT();
  const decochees = state.questionsNotaire?.decochees ?? [];
  const liste = useListe(state).filter((q) => !decochees.includes(q.id));
  let debut = 1;
  return (
    <article ref={docRef} aria-labelledby="h-doc-questions">
      <h2 id="h-doc-questions">Questions pour le notaire</h2>
      <p><T>Succession du père</T> — liste établie le {formatDate(localToday())}</p>
      {THEMES_QUESTIONS.map((th) => {
        const qs = liste.filter((q) => q.theme === th.id);
        if (!qs.length) return null;
        const start = debut;
        debut += qs.length;
        return (
          <section key={th.id}>
            <h3>{t(th.titre)}</h3>
            <ol start={start}>{qs.map((q) => <li key={q.id}>{q.perso ? q.texte : t(q.texte)}</li>)}</ol>
          </section>
        );
      })}
    </article>
  );
}
