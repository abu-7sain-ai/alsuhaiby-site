import { getCollection } from 'astro:content';
import { PERSON, SITE } from '../i18n';
// llms.txt: built from the published pages at every build, so it can never be stale. Only what the site already says:
// who runs it, the main sections, and every published Arabic page grouped by its car system (the page's own frontmatter).
const P = PERSON.ar;
export async function GET() {
  const entries = (await getCollection('videos', (e) => e.data.lang === 'ar')).sort((a, b) => b.data.views - a.data.views);
  const groups = new Map<string, typeof entries>();
  for (const e of entries) groups.set(e.data.system, [...(groups.get(e.data.system) ?? []), e]);
  const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  const one = (s: string) => s.replace(/\s+/g, ' ').trim();
  const lines = [
    `# ${P.garage} — ${P.name}`,
    '',
    `> نصائح صيانة وتصليح السيارات في الكويت من ${P.name}، ${P.job} وصاحب ${P.garage}.`,
    '',
    '## الأقسام الرئيسية',
    `- [الرئيسية](${SITE}/)`,
    `- [كل المواضيع](${SITE}/topics/)`,
    `- [بحث](${SITE}/search/)`,
    `- [عن ${P.name}](${SITE}/about/)`,
    `- [تواصل](${SITE}/contact/)`,
    '',
    ...sorted.flatMap(([system, list]) => [
      `## ${system}`,
      ...list.map((e) => `- [${one(e.data.title)}](${SITE}/${e.data.slug}/): ${one(e.data.summary)}`),
      '',
    ]),
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
