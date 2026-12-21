/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';

// WHY: a dot that continues a heading must never start a wrapped line, so it sits inside the <h2>,
// held to the title by a non-breaking space; the markup pins that, so this reads Panel.svelte's source.

const markupOf = (source: string): string =>
  source.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');

const readPanel = async (): Promise<string> => Bun.file(new URL('./Panel.svelte', import.meta.url)).text();

describe('Panel', () => {
  test('Panel_WithTitleDot_ShouldRenderANonBreakingSpaceBeforeTheDot', async () => {
    const markup = markupOf(await readPanel());
    const dot = markup.match(/<span class="panel-heading__dot">([^<]*)<\/span>/);
    expect(dot).not.toBeNull();
    expect(dot![1]).toMatch(/^(\{NBSP\}|&nbsp;|\u00A0)·$/);
    // WHY: `\s` would match a non-breaking space too, so name the plain one.
    expect(dot![1].startsWith(' ')).toBe(false);
    expect(dot![1]).not.toContain("{' '}");
  });

  test('Panel_WithTitleDot_ShouldImportNbspFromSeparators', async () => {
    const source = await readPanel();
    expect(source).toMatch(/import \{ NBSP \} from '\$lib\/util\/separators';/);
  });

  test('Panel_WithTitleDot_ShouldKeepTheDotInsideTheHeadingNotTheHeadSnippet', async () => {
    const markup = markupOf(await readPanel());
    const heading = markup.match(/<h2 class="panel-heading">([\s\S]*?)<\/h2>/);
    expect(heading).not.toBeNull();
    expect(heading![1]).toContain('panel-heading__dot');
    const afterHeading = markup.slice(markup.indexOf('</h2>'));
    expect(afterHeading.split('{@render head()}')[0]).not.toContain('·');
  });
});
