import { describe, expect, it } from 'vitest';
import { manifest } from '../src/pwa/manifest';

// Installability: Chrome and Safari need a name, a start URL, standalone display and
// 192 px and 512 px icons before they offer to install the app (D-001).
describe('PWA manifest', () => {
  it('has the fields browsers require to offer install', () => {
    expect(manifest.name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    const sizes = manifest.icons.map((i) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
  });

  it('has a maskable icon so Android does not shrink it into a white circle', () => {
    expect(manifest.icons.some((i) => 'purpose' in i && i.purpose === 'maskable')).toBe(true);
  });
});
