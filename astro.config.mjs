import { defineConfig } from 'astro/config';

// Once you have a domain, set `site` to turn on the hreflang links.
export default defineConfig({
  // site: 'https://your-domain.com',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
