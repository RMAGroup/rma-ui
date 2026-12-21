/// <reference types="bun" />
import { describe, expect, test } from 'bun:test';
import { blankJsComments } from './jsComments';

describe('blankJsComments', () => {
  test('blankJsComments_WithLineAndBlockComments_ShouldBlankThemAndKeepEveryNewline', () => {
    const code = 'const a = 1; // note #fff\n/* a\n b #000 */ const b = 2;\n';
    const out = blankJsComments(code);
    expect(out.split('\n').map((l) => l.trim())).toEqual(['const a = 1;', '', 'const b = 2;', '']);
    expect(out.length).toBe(code.length);
    expect(out.split('\n')).toHaveLength(code.split('\n').length);
  });

  test('blankJsComments_WithSlashesInStringTemplateOrRegexLiteral_ShouldNotTreatThemAsComments', () => {
    const url = "const u = 'https://x.test/a'; const c = '#fff';";
    expect(blankJsComments(url)).toBe(url);
    const tpl = 'const t = `http://x/${a}`; const c = 1;';
    expect(blankJsComments(tpl)).toBe(tpl);
    const re = "const r = /https?:\\/\\//; const q = /'/g; const c = 1;";
    expect(blankJsComments(re)).toBe(re);
  });

  test('blankJsComments_WithCommentInsideTemplateExpression_ShouldBlankItAndCarryOnTheTemplate', () => {
    const out = blankJsComments('const t = `a ${ /* #fff */ x } b`; // #000\nconst z = 1;');
    expect(out).not.toContain('#fff');
    expect(out).not.toContain('#000');
    expect(out).toContain('const z = 1;');
  });

  test('blankJsComments_WithUnterminatedString_ShouldEndItAtTheLineAndBlankTheNextComment', () => {
    const out = blankJsComments("const s = 'oops\n// #fff\nconst c = 1;");
    expect(out).not.toContain('#fff');
    expect(out).toContain('const c = 1;');
  });
});
