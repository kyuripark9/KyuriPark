// magpie-mark: the header logo. The figure itself (source, groups, pivots, wingbeat) is in
// dots.mjs, which also writes the dots into scene.template.xml: read its header for why.
// Build: node site/rive/tools/build.mjs site/rive/magpie-mark
import { PITCH, bird, template } from './dots.mjs';

// The template's dots must be the source's dots: a build with a stale block stops here.
const { fresh } = template();
if (!fresh) throw new Error('scene.template.xml: its dots are not what dots.mjs writes now. Run: node site/rive/magpie-mark/dots.mjs --write');

export default {
  pitch: PITCH,
  figures: { bird },
};
