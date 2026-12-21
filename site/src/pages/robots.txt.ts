import type { APIRoute } from 'astro';

// Everything may be crawled. The sitemap is named only when the site's address is known
// (SITE_URL, or "siteUrl" in content/site.json): @astrojs/sitemap is on under the same condition.
export const GET: APIRoute = ({ site }) => {
  const rules = ['User-agent: *', 'Allow: /'];
  if (site) rules.push('', `Sitemap: ${new URL('sitemap-index.xml', site).href}`);
  return new Response(rules.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
