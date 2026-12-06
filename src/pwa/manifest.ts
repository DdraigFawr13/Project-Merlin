// Web app manifest for the installable PWA (D-001). Kept in its own module so a test can check
// the fields browsers need before they offer "Add to Home Screen" / "Install app".
export const manifest = {
  name: 'Ember Archive',
  short_name: 'Ember Archive',
  description: 'A spellcasting RPG where every spell is really cast.',
  start_url: '.',
  scope: '.',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#14100d',
  theme_color: '#14100d',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
} as const;
