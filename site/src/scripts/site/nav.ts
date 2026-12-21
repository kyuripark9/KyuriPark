// After a navigation the keyboard starts at the new page's content, not at the old page's link.
// (The ClientRouter announces the new title itself, in its own live region.)
document.addEventListener('astro:after-swap', () => {
  if (window.location.hash) return; // the browser goes to the named place
  document.getElementById('main')?.focus({ preventScroll: true });
});

// A plate reached by the keyboard is brought whole into the window. The browser scrolls only as far
// as the title link that took the focus, which leaves the top of the picture, and of its ring,
// under the header. (html has scroll-padding-top for the header.) On document, which outlives
// every swap, so it is set once.
document.addEventListener('focusin', (event) => {
  const link = event.target instanceof Element ? event.target.closest('.plate-link') : null;
  if (link?.matches(':focus-visible')) link.closest('.plate')?.scrollIntoView({ block: 'nearest' });
});
