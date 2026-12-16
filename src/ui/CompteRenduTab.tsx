import { useContext, useId, useRef, useState } from 'react';
import type { AppState } from '../model/types';
import { A_CONFIRMER, A_FAIRE, DATE_RENDEZ_VOUS, DECISIONS, MANDATS, PROCHAIN_RENDEZ_VOUS, REPONSES } from '../model/compteRendu';
import { formatDate, localToday } from '../util/dates';
import { shareOrDownload } from '../persistence/io';
import { elementToPdf } from '../print/domToPdf';
import { NamesContext, useT } from './display';
import { CheckField } from './fields';

/** Compte rendu du rendez-vous chez le notaire : décisions, réponses, choses à faire, notes locales et PDF. */
export function CompteRenduTab({ state, update }: { state: AppState; update: (fn: (s: AppState) => void) => void }) {
  const ctx = useContext(NamesContext);
  const [prenoms, setPrenoms] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const docRef = useRef<HTMLElement>(null);
  const idNotes = useId();
  const notes = state.notesRendezVous ?? '';
  // Le PDF part d'une copie masquée (prénoms selon la case). Aucune attente avant le partage (activation utilisateur iOS).
  const creerPdf = async () => {
    if (!docRef.current) return;
    const bytes = elementToPdf(docRef.current, 'Compte rendu indicatif, à valider par le notaire');
    const how = await shareOrDownload(`compte-rendu-notaire-${localToday()}.pdf`, bytes, 'application/pdf');
    setMsg(how === 'annule' ? null : how === 'partage' ? 'PDF transmis à la feuille de partage.' : 'PDF téléchargé.');
  };
  return (
    <div className="stack">
      <article className="card printable" aria-labelledby="h-compte-rendu">
        <Contenu notes="" titreId="h-compte-rendu" />
      </article>

      <section className="card no-print" aria-labelledby="h-notes-rdv">
        <h2 id="h-notes-rdv">Mes notes</h2>
        <div className="q-ajout">
          <label htmlFor={idNotes}>Noms des proches qui signent, coordonnées, précisions…</label>
          <textarea id={idNotes} rows={5} maxLength={5000} value={notes} onChange={(e) => { const v = e.target.value; update((s) => { s.notesRendezVous = v; }); }} />
          <p className="small">Ces notes restent sur cet appareil. Elles sont reprises telles quelles dans le PDF et dans l’export JSON, noms compris.</p>
        </div>
        <CheckField label="Afficher les prénoms dans le PDF du compte rendu" checked={prenoms} onChange={setPrenoms} />
        <div className="row"><button type="button" onClick={() => void creerPdf()}>Créer le PDF du compte rendu</button></div>
        {msg && <p className="small" role="status">{msg}</p>}
      </section>

      <div hidden>
        <NamesContext.Provider value={{ names: ctx.names, show: prenoms }}>
          <article ref={docRef}><Contenu notes={notes} /></article>
        </NamesContext.Provider>
      </div>
    </div>
  );
}

function Contenu({ notes, titreId }: { notes: string; titreId?: string }) {
  const t = useT();
  const liste = (points: string[]) => <ul>{points.map((p) => <li key={p}>{t(p)}</li>)}</ul>;
  const cases = (points: string[]) => <ul className="checklist">{points.map((p) => <li key={p}>☐ {t(p)}</li>)}</ul>;
  return (
    <>
      <h2 id={titreId}>Rendez-vous chez le notaire du {formatDate(DATE_RENDEZ_VOUS)}</h2>
      <p>Résumé d’une retranscription automatique, parfois imprécise. Les réponses du notaire étaient orales : seuls ses écrits et les actes font foi.</p>
      <h3>Prochain rendez-vous</h3>
      <p>{t(PROCHAIN_RENDEZ_VOUS)}</p>
      <h3>Ce qui est décidé</h3>
      {liste(DECISIONS)}
      <h3>À faire</h3>
      {cases(A_FAIRE)}
      <h3>À faire confirmer par le notaire</h3>
      {cases(A_CONFIRMER)}
      <h3>Contenu prévu des deux mandats</h3>
      {MANDATS.map((m) => (
        <section key={m.titre}>
          <h4>{t(m.titre)}</h4>
          <dl className="kv">{m.lignes.map(([k, v]) => <div key={k} className="kv-ligne"><dt>{k}</dt><dd>{t(v)}</dd></div>)}</dl>
        </section>
      ))}
      <h3>Ce que le notaire a expliqué</h3>
      {REPONSES.map((r) => <section key={r.titre}><h4>{t(r.titre)}</h4>{liste(r.points)}</section>)}
      {notes.trim() && <><h3>Notes</h3>{notes.split('\n').filter((l) => l.trim()).map((l, i) => <p key={i}>{l}</p>)}</>}
    </>
  );
}
