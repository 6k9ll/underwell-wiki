import { defineConfig } from 'astro/config';

// Public address, used for canonical and hreflang links and the share picture. Change it if you move to your own domain.
export default defineConfig({
  site: 'https://underwell-wiki.vercel.app',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
