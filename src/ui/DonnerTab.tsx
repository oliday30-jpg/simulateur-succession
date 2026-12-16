import { useId, useState, type ReactNode } from 'react';
import type { Situation } from '../model/types';
import { calculerDon, donMaximum, partDuPere, reglagesDepuis, type ModeBareme, type Reglages, type ResultatDon } from '../engine/donner';
import { centsToInput, euros, formatEUR, parseEUR, type Cents } from '../util/money';
import { formatFrac } from '../util/fraction';
import { localToday } from '../util/dates';

/** Réglages modifiés par l'utilisateur ; les autres suivent l'onglet Situation. Gardés en mémoire seulement. */
export type Essai = Partial<Reglages>;

const CHOIX = [0, 25000, 50000, 75000, 100000].map(euros);
const HORIZON = 15;
const eur = (c: Cents) => formatEUR(Math.round(c / 100) * 100, { round: true });
/** Impôts estimés : arrondis à la centaine d'euros pour la lecture. */
const cent = (c: Cents) => Math.round(c / 10000) * 10000;
const plage = (lo: Cents, hi: Cents) => (cent(lo) === cent(hi) ? eur(cent(hi)) : `${eur(cent(lo))} à ${eur(cent(hi))}`);
const ans = (n: number) => `${n} ${n > 1 ? 'ans' : 'an'}`;
export function duree(mois: number): string {
  const a = Math.floor(mois / 12), m = mois % 12;
  return [a ? ans(a) : '', m ? `${m} mois` : ''].filter(Boolean).join(' et ') || 'moins d’un mois';
}

/** Curseur + case de saisie ; une saisie vide ou invalide garde la dernière valeur. */
function Curseur({ label, aide, value, max, step, entier, onChange, children }: {
  label: string; aide?: string; value: number | null; max: number; step: number; entier?: boolean; onChange: (v: number) => void; children?: ReactNode;
}) {
  const id = useId();
  const [texte, setTexte] = useState<string | null>(null);
  const affiche = value === null ? '' : entier ? String(value) : centsToInput(value);
  const saisir = (t: string) => {
    setTexte(t);
    if (entier) { if (/^\d+$/.test(t.trim())) onChange(Math.min(max, Number(t))); return; }
    const p = parseEUR(t);
    if (p.ok && p.value !== null && p.value >= 0) onChange(p.value);
  };
  return (
    <div className="dg-champ">
      <label htmlFor={id}>{label}</label>
      {aide && <small className="hint block">{aide}</small>}
      <div className="dg-ligne">
        <input type="range" aria-label={`${label} (curseur)`} min={0} max={max} step={step} value={Math.min(value ?? 0, max)}
          onChange={(e) => { setTexte(null); onChange(Number(e.target.value)); }} />
        <input id={id} type="text" inputMode={entier ? 'numeric' : 'decimal'} value={texte ?? affiche} placeholder="?"
          onChange={(e) => saisir(e.target.value)} onBlur={() => setTexte(null)} />
        <span>{entier ? 'ans' : '€'}</span>
      </div>
      {children}
    </div>
  );
}

/** Courbe de l'épargne sur 15 ans : SVG étiré, textes et repères en HTML (aucune mesure de largeur). */
function Courbe({ r, choix, rien }: { r: Reglages; choix: ResultatDon; rien: ResultatDon }) {
  const haut = Math.max(rien.depart, 1);
  const x = (a: number) => (a / HORIZON) * 100, y = (v: Cents) => 100 - (v / haut) * 100;
  const points = (q: ResultatDon) => {
    const vide = r.plus > 0 ? q.depart / r.plus / 12 : Infinity;
    const pts: [number, number][] = [[0, q.depart]];
    if (vide < HORIZON) pts.push([vide, 0]);
    pts.push([HORIZON, Math.max(0, q.depart - r.plus * 12 * HORIZON)]);
    return pts.map(([a, v]) => `${x(a)},${y(v)}`).join(' ');
  };
  const compare = choix.depart !== rien.depart;
  return (
    <figure className="dg-courbe">
      {compare && <figcaption className="small">Trait plein : avec mon choix. Pointillés : sans don ({eur(rien.reste)} à ce moment-là).</figcaption>}
      <div className="dg-trace" role="img" aria-label={`Épargne au fil des années : ${eur(choix.depart)} maintenant, ${eur(choix.reste)} dans ${ans(r.ans)}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polygon points={`0,100 ${points(choix)} 100,100`} className="dg-aire" />
          {compare && <polyline points={points(rien)} className="dg-sans" />}
          <polyline points={points(choix)} className="dg-avec" />
          <line x1={x(r.ans)} x2={x(r.ans)} y1="0" y2="100" className="dg-repere" />
        </svg>
        <span className="dg-point" style={{ left: `${x(r.ans)}%`, top: `${y(choix.reste)}%` }} />
      </div>
      <div className="dg-axe small" aria-hidden="true"><span>0</span><span>5 ans</span><span>10 ans</span><span>15 ans</span></div>
    </figure>
  );
}

function Barre({ titre, res, max }: { titre: string; res: ResultatDon; max: Cents }) {
  const now = res.droitsDon + res.droitsMaison;
  return (
    <div className="dg-barre">
      <div><span>{titre}</span> <strong>{plage(res.total.lo, res.total.hi)}</strong></div>
      <i aria-hidden="true"><u style={{ width: `${(now / max) * 100}%` }} /><u style={{ width: `${(res.deces.hi / max) * 100}%` }} /></i>
      <small className="hint">{eur(now)} maintenant, {plage(res.deces.lo, res.deces.hi)} au décès</small>
    </div>
  );
}

function gain(choix: ResultatDon, rien: ResultatDon): string {
  const min = cent(rien.total.hi) - cent(choix.total.hi), max = cent(rien.total.hi) - cent(choix.total.lo);
  if (min > 0) return `La famille paie en tout ${min === max ? eur(min) : `${eur(min)} à ${eur(max)}`} d’impôts en moins.`;
  if (max > 0) return `Le gain n’est pas certain : au mieux ${eur(max)} d’impôts en moins.`;
  if (max === 0) return 'Ce choix ne fait pas baisser le total des impôts.';
  return `Dans ce cas, donner coûte plus cher en impôts : au moins ${eur(-max)} de plus.`;
}

export function DonnerTab({ s, essai, setEssai, aujourdhui = localToday() }: { s: Situation; essai: Essai; setEssai: (e: Essai) => void; aujourdhui?: string }) {
  const r: Reglages = { ...reglagesDepuis(s), ...essai };
  const set = (p: Essai) => setEssai({ ...essai, ...p });
  const part = partDuPere(s);
  const choix = calculerDon(r, part, aujourdhui);
  const rien = calculerDon({ ...r, don: 0, donMaison: false }, part, aujourdhui);
  // Décès dès 2028 : rappeler aussi le total au barème actuel, la règle de 2028 pouvant encore changer.
  const apres2027 = choix !== null && choix.profil.statut !== 'en_vigueur' && r.bareme !== 'constant2026';
  const rienActuel = apres2027 ? calculerDon({ ...r, don: 0, donMaison: false, bareme: 'constant2026' }, part, aujourdhui) : null;
  const choixActuel = apres2027 ? calculerDon({ ...r, bareme: 'constant2026' }, part, aujourdhui) : null;
  const donMax = r.epargne === null ? 0 : donMaximum(r.epargne, aujourdhui);
  const don = Math.min(r.don, donMax);
  const supp = eur(r.plus);

  return (
    <div className="dg">
      <section className="card" aria-labelledby="dg-h">
        <h2 id="dg-h">Donner ou garder ?</h2>
        <p>Je choisis les montants et je vois ce qui me reste pour vivre. Ne rien donner est aussi un choix.</p>
        <p className="muted small">Calculateur à utiliser avec le père. Les montants de départ viennent de l’onglet « Situation et sources ». Les essais faits ici ne modifient rien ailleurs et ne sont pas enregistrés.</p>
      </section>
      <div className="dg-cols">
        <section className="card" aria-labelledby="dg-reglages">
          <h2 id="dg-reglages">Ma situation</h2>
          <Curseur label="Valeur de la maison entière" value={r.maison} max={euros(600000)} step={euros(5000)} onChange={(maison) => set({ maison })} />
          <Curseur label="Mon épargne" value={r.epargne} max={euros(400000)} step={euros(5000)} onChange={(epargne) => set({ epargne })} />
          <Curseur label="Ma pension par mois" value={r.pension} max={euros(5000)} step={euros(50)} onChange={(pension) => set({ pension })} />
          <h2>Ce que je décide</h2>
          <Curseur label="Argent que je donne maintenant" value={don} max={Math.floor(donMax / 100000) * 100000} step={euros(1000)} onChange={(v) => set({ don: Math.min(v, donMax) })}>
            <div className="row">
              {CHOIX.map((c) => <button key={c} type="button" aria-pressed={don === c} disabled={c > donMax} onClick={() => set({ don: c })}>{c ? eur(c) : 'Rien'}</button>)}
            </div>
          </Curseur>
          <label className="dg-coche"><input type="checkbox" checked={r.donMaison} onChange={(e) => set({ donMaison: e.target.checked })} />
            <span>Je donne aussi ma part de la maison, soit {formatFrac(part)}<small className="hint block">Je garde l’usufruit : je peux y vivre ou la louer.</small></span></label>
          <h2>Si j’ai besoin de plus</h2>
          <Curseur label="Ce que je dépense en plus de ma pension, par mois" aide="Par exemple pour payer un home." value={r.plus} max={euros(4000)} step={euros(50)} onChange={(plus) => set({ plus })}>
            {r.pension !== null && <small className="hint block">En tout, je peux dépenser {eur(r.pension + r.plus)} par mois.</small>}
          </Curseur>
          <Curseur label="Je regarde dans combien d’années ?" value={r.ans} max={HORIZON} step={1} entier onChange={(n) => set({ ans: n })} />
          <details>
            <summary>Autres réglages</summary>
            <div className="dg-champ">
              <label htmlFor="dg-bareme">Barème des droits de succession</label>
              <select id="dg-bareme" value={r.bareme} onChange={(e) => set({ bareme: e.target.value as ModeBareme })}>
                <option value="decret2024">Selon l’année : actuel, puis barème voté pour 2028</option>
                <option value="constant2026">Barème actuel, même après 2027</option>
                <option value="annonce2026">Selon l’année : actuel, puis réforme annoncée (hypothèse)</option>
              </select>
            </div>
            <label className="dg-coche"><input type="checkbox" checked={r.logement} onChange={(e) => set({ logement: e.target.checked })} />
              <span>Taux réduit du logement familial<small className="hint block">À confirmer par le notaire, surtout en cas de départ au home.</small></span></label>
          </details>
          <button type="button" onClick={() => setEssai({})}>Revenir aux montants de départ</button>
        </section>

        {choix && rien ? (
          <div>
            <section className="card" aria-labelledby="dg-reste" data-testid="dg-reste">
              <h2 id="dg-reste">{r.ans ? `Dans ${ans(r.ans)}, il me reste` : 'Aujourd’hui, il me reste'}</h2>
              <p className="dg-grand">{eur(choix.reste)}</p>
              <p>
                {choix.mois === null ? 'Ma pension suffit : je ne touche pas à mon épargne.'
                  : choix.manque > 0 ? <><strong>⚠ Mon épargne est vide après {duree(choix.mois)}.</strong> Ensuite, il me manque {supp} par mois.</>
                    : `Mon épargne peut payer ces ${supp} par mois pendant ${duree(choix.mois)}.`}
                {don > 0 && rien.mois !== null && ` Sans don, elle tiendrait ${duree(rien.mois)}.`}
                {r.donMaison ? ' Je garde l’usufruit de la maison.' : ' Je garde aussi mes droits sur la maison.'}
              </p>
              <Courbe r={r} choix={choix} rien={rien} />
            </section>
            <section className="card" aria-labelledby="dg-impots" data-testid="dg-impots">
              <h2 id="dg-impots">Impôts en tout, si je décède {r.ans ? `dans ${ans(r.ans)}` : 'aujourd’hui'}</h2>
              <Barre titre="Si je ne donne rien" res={rien} max={Math.max(rien.total.hi, choix.total.hi, 1)} />
              {(don > 0 || r.donMaison) && <>
                <Barre titre="Avec mon choix" res={choix} max={Math.max(rien.total.hi, choix.total.hi, 1)} />
                <p><strong>{gain(choix, rien)}</strong></p>
              </>}
              {rienActuel && choixActuel && (
                <p data-testid="dg-actuel">Avec le barème actuel (décès avant 2028), ce serait {plage(rienActuel.total.lo, rienActuel.total.hi)} sans rien donner
                  {(don > 0 || r.donMaison) && <> et {plage(choixActuel.total.lo, choixActuel.total.hi)} avec mon choix</>}. Les règles de 2028 peuvent encore changer.</p>
              )}
              <p className="small"><span className="badge st-a_confirmer">? estimation à confirmer</span> {choix.profil.label}.
                {r.donMaison && ' Il faut ajouter les frais de notaire pour la maison.'}
                {choix.deces.lo !== choix.deces.hi && ' La fourchette vient d’une règle sur les donations récentes (réserve de progressivité) que le notaire doit confirmer.'}</p>
            </section>
          </div>
        ) : <section className="card"><p className="warn" role="status">Indiquez la valeur de la maison et l’épargne pour voir le résultat.</p></section>}
      </div>
      <section className="card" aria-labelledby="dg-savoir">
        <h2 id="dg-savoir">À savoir avant de décider</h2>
        <ul>
          <li>Un don est en principe définitif. Le notaire peut y ajouter des protections, comme le retour de l’argent si mon fils décède avant moi.</li>
          <li>Le don est supposé fait aujourd’hui à mon fils et enregistré, avec 3,3 % d’impôt que je paie. Mon fils est supposé être mon seul héritier.</li>
          <li>Le calcul ne compte ni intérêts, ni hausse des prix, ni frais de notaire, ni loyer si la maison est louée.</li>
          <li>Le barème de 2028 est voté, mais une autre réforme est annoncée : il peut encore changer.</li>
        </ul>
      </section>
      {choix && <div className="dg-resume no-print" aria-hidden="true"><span>Il me reste<b>{eur(choix.reste)}</b></span><span>Impôts en tout<b>{plage(choix.total.lo, choix.total.hi)}</b></span></div>}
    </div>
  );
}
