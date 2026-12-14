// POP! in DM Serif Display 400 as halftone dots, for Home's mark (build.py's HOME_MARK_POP),
// the site's display face since 2026-12-13 (Bodoni Moda 613 before; the user's ask, the main
// font changed: "응 1,2 번 둘다 고쳐줘"). About's POP! (assets/about/pop-dots.json) is the
// same at 15 rows (48 by 16).
// Run in the browser on any page of the site (the face loaded), e.g. in the console:
//   copy(JSON.stringify(samplePop(20)))
// and paste into tools/home/pop-dots.json. rows: the capitals' height in dots (20 since
// 2026-12-13, the user's ask: "POP! 글자 더 크게, 새의 크기를 고려해서"; draft 3 was 15, 48 dots
// wide, now 64 by 22; 63 by 21 in Bodoni Moda). Each cell is the share of it the letters cover, 0 to 1 (none under 0.02);
// build.py draws a dot as wide as its square root. As the draft's: the letters drawn on a
// canvas S px a cell (DM Serif Display has one cut; Bodoni Moda took its largest optical size), the letters
// 0.02 of the capitals' height apart (TRACK).
// eslint-disable-next-line no-unused-vars
async function samplePop(rows = 20, text = "POP!") {
  const S = 24, TRACK = 0.02;
  const font = "400 SIZE 'DM Serif Display'";
  await document.fonts.load(font.replace("SIZE", "100px"));
  const cap = rows * S;
  const m = document.createElement("canvas").getContext("2d");
  m.font = font.replace("SIZE", "100px");
  const size = (100 * cap) / m.measureText("H").actualBoundingBoxAscent;
  m.font = font.replace("SIZE", `${size}px`);
  const chars = [...text];
  const widths = chars.map((ch) => m.measureText(ch).width);
  const cols = Math.ceil((widths.reduce((a, b) => a + b, 0) + TRACK * cap * (chars.length - 1)) / S) + 2;
  const c = document.createElement("canvas");
  c.width = cols * S;
  c.height = cap + S * 2;          // room under the baseline for the O's overshoot
  const g = c.getContext("2d");
  g.font = font.replace("SIZE", `${size}px`);
  g.textBaseline = "alphabetic";
  let x = S;
  chars.forEach((ch, i) => { g.fillText(ch, x, cap + S * 0.5); x += widths[i] + TRACK * cap; });
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const cells = [];
  for (let r = 0; r < rows + 2; r++) {
    for (let q = 0; q < cols; q++) {
      let sum = 0, n = 0;
      for (let y = r * S; y < (r + 1) * S; y += 2) {
        for (let xx = q * S; xx < (q + 1) * S; xx += 2) { sum += data[(y * c.width + xx) * 4 + 3]; n++; }
      }
      const v = sum / n / 255;
      if (v > 0.02) cells.push([q, r, Math.round(v * 1000) / 1000]);
    }
  }
  const q0 = Math.min(...cells.map((d) => d[0])), r0 = Math.min(...cells.map((d) => d[1]));
  cells.forEach((d) => { d[0] -= q0; d[1] -= r0; });
  return { cols: Math.max(...cells.map((d) => d[0])) + 1, rows: Math.max(...cells.map((d) => d[1])) + 1, cells };
}
