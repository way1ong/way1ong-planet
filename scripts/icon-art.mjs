// The app's icon: a globe with a pyramid standing on its land. Our own picture; the colours are the app's tokens.
export const TOKENS = { ground: '--bg', globe: '--icon-globe', land: '--icon-land', stone: '--accent', shade: '--stone-shade', air: '--air' };

/** The picture on a square of `size`; `full` — the ground fills the square (maskable, Apple), else rounded. */
export function picture(size, { full, share }, C) {
  const c = size / 2;
  const r = (size * share) / 2;
  const ground = full ? `<rect width="${size}" height="${size}" fill="${C.ground}"/>` : `<rect width="${size}" height="${size}" rx="${size * 0.22}" fill="${C.ground}"/>`;
  // The globe fills the picture; the pyramid stands on a patch of its land, its sunny face on the left and its
  // shaded face on the right.
  const gy = c;
  const gr = r;
  const globe = `<circle cx="${c}" cy="${gy}" r="${gr + r * 0.05}" fill="${C.air}" opacity="0.35"/><circle cx="${c}" cy="${gy}" r="${gr}" fill="${C.globe}"/>`;
  const land = `<clipPath id="g"><circle cx="${c}" cy="${gy}" r="${gr}"/></clipPath><g clip-path="url(#g)" fill="${C.land}"><ellipse cx="${c - gr * 0.05}" cy="${gy + gr * 0.42}" rx="${gr * 0.78}" ry="${gr * 0.3}"/><ellipse cx="${c - gr * 0.78}" cy="${gy - gr * 0.45}" rx="${gr * 0.34}" ry="${gr * 0.22}"/><ellipse cx="${c + gr * 0.8}" cy="${gy - gr * 0.2}" rx="${gr * 0.3}" ry="${gr * 0.26}"/></g>`;
  const base = gy + gr * 0.36;
  const half = gr * 0.5;
  const top = gy - gr * 0.5;
  const apex = `${c - gr * 0.03} ${top}`;
  const turn = c + half * 0.22;
  const pyramid = `<path d="M ${c - half} ${base} L ${apex} L ${turn} ${base + gr * 0.07} Z" fill="${C.stone}"/><path d="M ${turn} ${base + gr * 0.07} L ${apex} L ${c + half} ${base} Z" fill="${C.shade}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${ground}${globe}${land}${pyramid}</svg>`;
}

/** How much of the square the picture takes: browser tab and launcher, maskable (the middle 80 % stays), Apple. */
export const SHARE = { plain: 0.7, maskable: 0.56, apple: 0.64 };
