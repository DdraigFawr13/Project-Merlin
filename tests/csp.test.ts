import { describe, expect, it } from 'vitest';
import html from '../index.html?raw';

// First-deploy security check F1 (SEC-6): the page carries a Content-Security-Policy that
// allows only the app's own files, so injected markup can't load or run outside code.
const meta = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);

describe('Content-Security-Policy', () => {
  it('is set in index.html', () => {
    expect(meta).not.toBeNull();
  });

  const policy = new Map<string, string[]>(
    (meta?.[1] ?? '')
      .split(';')
      .map((d: string) => d.trim().split(/\s+/))
      .filter((p: string[]) => p[0])
      .map(([name, ...values]: string[]): [string, string[]] => [name ?? '', values]),
  );

  it.each(['default-src', 'script-src', 'connect-src'])('limits %s to the app itself', (d) => {
    expect(policy.get(d)).toEqual(["'self'"]);
  });

  it('blocks plugins and base-tag hijacks', () => {
    expect(policy.get('object-src')).toEqual(["'none'"]);
    expect(policy.get('base-uri')).toEqual(["'none'"]);
  });
});
