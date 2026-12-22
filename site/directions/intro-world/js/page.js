// page.js: the hero page as it comes together after POP!, shared by the long intro and the short one.
const NS = 'http://www.w3.org/2000/svg';
const dotsSVG = (svg, list) => { for (const [x, y, r] of list) { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', r); svg.appendChild(c); } };
dotsSVG($('.logo svg'), DATA.logo.map(([x, y]) => [x, y, .44]));
dotsSVG($('.pop'), DATA.pop.cells.map(([c, r, s]) => [c + .5, r + .5, (s * DATA.pop.dot * .5).toFixed(3)]));
for (const img of $$('img[data-cover]')) img.src = DATA.covers[img.dataset.cover];

// the headline, a letter a span: they rise in, one after another, as the page comes together
const letter = (ch, k) => `<span class="l" data-k="${k}"><span class="li">${ch === ' ' ? ' ' : ch}</span></span>`;
{ let n = 0; $('h1 .words').innerHTML = SAID.split(' ').map((w) => `<span class="wd">${[...w].map((ch) => letter(ch, n++)).join('')}</span>`).join(' '); }
const HL = $$('h1 .l');
// when each part of the page comes in, after POP! (on the page's own clock, tau)
{
  const at = (sel, a, step = 0) => $$(sel).forEach((el, i) => BUILD.set(el, a + i * step));
  at('.pitch', 1.85); at('.proof li', 2.0, .08); at('.cta [data-b]', 2.3, .07); at('figcaption', 2.45);
  at('.work h2', 2.2); at('.tile h3', 2.5, .14); at('.tile p:not(.out)', 2.56, .14); at('.tile .out', 2.62, .14);
  at('.hd nav a', 1.5, .07); at('.proof', 1.95); at('.ft', 2.7);
}
/** The page at tau (time since POP!, on the page's clock): the headline's letters rise, POP! and the logo land, the rest comes in. */
function pageState(tau) {
  css($('#site'), 'opacity', tau >= -.02 ? '1' : '0');
  css($('#ctl'), 'opacity', (1 - sm(seg(tau, 0, .3))).toFixed(3));
  HL.forEach((el) => {
    const k = +el.dataset.k, a = HAND + .45 + k * .016, u = eo(seg(tau, a, a + .55));
    css(el, 'opacity', u > 0 ? sm(seg(u, 0, .6)).toFixed(3) : '0');
    css(el.firstChild, 'transform', u > 0 && u < 1 ? `translateY(${((1 - u) * .42).toFixed(3)}em)` : 'none');
  });
  css($('.pop'), 'opacity', tau >= 1.76 ? '1' : '0');
  css($('.logo svg'), 'opacity', SHORT ? sm(seg(tau, 1.35, 1.8)).toFixed(3) : tau >= 1.7 ? '1' : '0');
  css($('.hd .rule'), 'transform', `scaleX(${eo(seg(tau, .9, 1.6)).toFixed(4)})`);
  for (const [el, a] of BUILD) {
    if (el.classList.contains('pitch')) { const u = eo(seg(tau, a, a + .7)); css(el, 'opacity', u > 0 ? '1' : '0'); css(el, 'clipPath', u < 1 ? `inset(0 ${((1 - u) * 100).toFixed(1)}% 0 0)` : 'none'); }
    else rise(el, tau, a);
  }
}
