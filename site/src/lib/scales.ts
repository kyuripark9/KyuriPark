// The four scales (site.json, scales) with the works at each, for Home's strip and About's table.
// One source for both pages: a work stands at a scale when its own category says so, the same
// words its plate carries as tags. (scalesDrawing.key names works too, but as the examples of its
// sentences, which link to them where they stand.) Server-side only (frontmatter).
import type { Project, Site, Tag } from './content';

/** A scale's name on the site (Object, Branding, Digital) to the tag its works carry. Space has none. */
const TAG: Record<string, Tag> = { Object: 'Object', Branding: 'Brand', Digital: 'Digital' };

export type Scale = Site['scales'][number] & {
  /** As the site says it: Object, Branding, Digital, Space. */
  name: string;
  /** The tag on its works' plates; none for Space. */
  tag?: Tag;
  works: Project[];
};

export function scalesOf(site: Site, projects: Project[]): Scale[] {
  return site.scales.map((scale) => {
    const name = scale.aboutName ?? scale.name;
    const tag = TAG[name];
    return { ...scale, name, tag, works: tag ? projects.filter((project) => project.tags.includes(tag)) : [] };
  });
}
