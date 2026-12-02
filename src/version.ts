/**
 * Numéro de version affiché en bas de l'application (pied de page).
 * Sert surtout à vérifier, sur l'iPhone, que la dernière version publiée est bien chargée (cache hors connexion).
 */
export interface AppVersion { version: string; commit: string; buildDate: string }

export const APP_VERSION: AppVersion = {
  version: __APP_VERSION__,
  commit: __APP_COMMIT__,
  buildDate: __APP_BUILD_DATE__,
};

/** « Version 0.1.0 · commit eaa0865 · compilée le 02/12/2026 » ; éléments absents omis. */
export function formatVersion(v: AppVersion): string {
  const parts = [`Version ${v.version}`];
  if (v.commit) parts.push(`commit ${v.commit}`);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.buildDate);
  if (m) parts.push(`compilée le ${m[3]}/${m[2]}/${m[1]}`);
  return parts.join(' · ');
}
