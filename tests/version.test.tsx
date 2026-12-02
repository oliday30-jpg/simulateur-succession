import { render, screen } from '@testing-library/react';
import { App } from '../src/App';
import { formatVersion } from '../src/version';
import { etatSansContrats } from './sansContrats';

describe('numéro de version', () => {
  it('format complet : version, commit, date jj/mm/aaaa', () => {
    expect(formatVersion({ version: '0.1.0', commit: 'eaa0865', buildDate: '2026-12-02' }))
      .toBe('Version 0.1.0 · commit eaa0865 · compilée le 02/12/2026');
  });
  it('commit inconnu (pas de git) et date invalide : omis', () => {
    expect(formatVersion({ version: '1.2.3', commit: '', buildDate: '' })).toBe('Version 1.2.3');
  });
  it('affiché en bas de l’application', () => {
    render(<App initial={etatSansContrats()} />);
    const v = screen.getByTestId('app-version');
    // Version issue de package.json, injectée par vite.config.ts (aussi sous Vitest).
    expect(v.textContent).toMatch(/^Version \d+\.\d+\.\d+/);
    expect(v.textContent).toMatch(/compilée le \d{2}\/\d{2}\/\d{4}/);
  });
});
