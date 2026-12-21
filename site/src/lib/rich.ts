// The two marks the content uses in running text: [label](url) for a link and *words* for emphasis.
// Used for the Q&A answers, the About headline and the story lines.
//
//   <p set:html={rich(answer)} />        "like [TypeLab](/work/typelab/)" → like <a href="/work/typelab/">TypeLab</a>
//   <meta content={plain(answer)} />     → "like TypeLab"

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (char) => ESCAPES[char] ?? char);

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;
// The words must begin and end on a character, so "2 * 3 * 4" stays as it is.
const EMPHASIS = /\*(\S(?:[^*\n]*\S)?)\*/g;

/** A page of this site, a place on the page, or an http(s), mailto or tel address. Nothing else becomes a link. */
const SAFE_URL = /^(?:https?:\/\/|mailto:|tel:|\/(?!\/)|#|\.{1,2}\/)/i;
const EXTERNAL_URL = /^https?:\/\//i;

/**
 * Content text as HTML: escaped first, then [label](url) becomes a link (rel="noopener" on external
 * ones) and *words* become <em>. Put it in the page with set:html.
 */
export function rich(text: string): string {
  return escapeHtml(text)
    .replace(LINK, (_whole, label: string, url: string) => {
      if (!SAFE_URL.test(url)) return label;
      const rel = EXTERNAL_URL.test(url) ? ' rel="noopener"' : '';
      return `<a href="${url}"${rel}>${label}</a>`;
    })
    .replace(EMPHASIS, '<em>$1</em>');
}

/** Content text with the marks taken off: for alt text, titles, descriptions and aria-labels. */
export function plain(text: string): string {
  return text.replace(LINK, '$1').replace(EMPHASIS, '$1');
}
