import { describe, expect, test } from 'bun:test';
import {
  applyExceptions,
  findPersonNameFindings,
  isCheckedPath,
  type PersonNameException,
} from './personNameRules';

const svelte = (template: string) => `<script lang="ts">\n  let x = 1;\n</script>\n\n${template}\n`;

describe('findPersonNameFindings', () => {
  test('findPersonNameFindings_WithHandBuiltLinkToUserDetails_ShouldFlagItInMarkupAndCode', () => {
    const f = findPersonNameFindings('src/a.svelte', svelte(`<Link path="/users/:id" params={{ id: '1' }}>{n}</Link>`));
    expect(f.map((x) => x.rule)).toEqual(['link']);
    expect(findPersonNameFindings('src/a.ts', `const h = p('/users/:id', { params: { id } });`)).toHaveLength(1);
  });
  test('findPersonNameFindings_WithOtherRoutesTheEditRouteOrComments_ShouldNotFlagALink', () => {
    expect(findPersonNameFindings('src/a.ts', `navigate('/users/:id/edit', {})`)).toEqual([]);
    expect(findPersonNameFindings('src/a.ts', `// goes to '/users/:id' later`)).toEqual([]);
    expect(findPersonNameFindings('src/a.ts', `p('/vendors/:id')`)).toEqual([]);
  });

  test('findPersonNameFindings_WithPlainCreatedByColumn_ShouldFlagTheColumn', () => {
    const f = findPersonNameFindings('src/a.svelte', `const cols = [\n  { key: 'created', label: 'Created' },\n  { key: 'createdBy', label: 'Created By' },\n];`);
    expect(f).toEqual([{ file: 'src/a.svelte', line: 3, rule: 'column', detail: 'createdBy' }]);
  });
  test('findPersonNameFindings_WithPersonOrPeopleColumnOnOneLineOrSeveral_ShouldPass', () => {
    expect(findPersonNameFindings('src/a.ts', `{ key: 'createdBy', label: 'By', person: (r) => r.createdById }`)).toEqual([]);
    expect(
      findPersonNameFindings('src/a.ts', `{\n  key: 'requestedBy',\n  label: 'Requested By',\n  truncate: 16,\n  person: (row) => row.requestedById,\n}`),
    ).toEqual([]);
    expect(findPersonNameFindings('src/a.ts', `{ key: 'recipients', label: 'Approvers', people: (r) => [] }`)).toEqual([]);
  });
  test('findPersonNameFindings_WithXlsxExportColumnOrNonPersonKey_ShouldNotFlagTheColumn', () => {
    expect(findPersonNameFindings('src/a.ts', `{ header: 'Created By', key: 'createdBy' }`)).toEqual([]);
    expect(findPersonNameFindings('src/a.ts', `{ key: 'vendorName', label: 'Vendor' }`)).toEqual([]);
  });

  test('findPersonNameFindings_WithMustacheOverAPersonField_ShouldFlagText', () => {
    const f = findPersonNameFindings('src/a.svelte', svelte(`<LabelValue label="Created by">{data.requestedByName}</LabelValue>`));
    expect(f).toHaveLength(1);
    expect(f[0].rule).toBe('text');
    expect(f[0].line).toBe(5);
  });
  test('findPersonNameFindings_WithPersonNameScriptBlockOrHtmlComment_ShouldNotFlagText', () => {
    expect(findPersonNameFindings('src/a.svelte', svelte(`<PersonName id={d.id} name={d.requestedByName} />`))).toEqual([]);
    expect(findPersonNameFindings('src/a.svelte', `<script lang="ts">\n  const s = \`{x.createdBy}\`;\n</script>\n<p>hi</p>`)).toEqual([]);
    expect(findPersonNameFindings('src/a.svelte', svelte(`<!-- shows {data.createdBy} -->\n<p>x</p>`))).toEqual([]);
  });
  test('findPersonNameFindings_WithPersonFieldInATsFile_ShouldNotFlagText', () => {
    expect(findPersonNameFindings('src/a.ts', `const t = '{data.createdBy}';`)).toEqual([]);
  });
});

describe('applyExceptions', () => {
  const finding = { file: 'src/a.ts', line: 3, rule: 'column' as const, detail: 'createdBy' };
  const exception: PersonNameException = {
    file: 'src/a.ts',
    rule: 'column',
    match: 'createdBy',
    kind: 'no-person',
    reason: 'every row says Unknown; there is no person to open',
  };
  test('applyExceptions_WithListedOrUnlistedException_ShouldCoverOnlyTheListedFinding', () => {
    expect(applyExceptions([finding], [exception]).failing).toEqual([]);
    expect(applyExceptions([finding], []).failing).toEqual([finding]);
  });
  test('applyExceptions_WithExceptionMatchingNothing_ShouldReportItStale', () => {
    const r = applyExceptions([], [exception]);
    expect(r.stale).toEqual([exception]);
  });
  test('applyExceptions_WithFindingInAnotherFileOrRule_ShouldStillFail', () => {
    expect(applyExceptions([{ ...finding, file: 'src/b.ts' }], [exception]).failing).toHaveLength(1);
    expect(applyExceptions([{ ...finding, rule: 'text' }], [exception]).failing).toHaveLength(1);
  });
});

describe('isCheckedPath', () => {
  test('isCheckedPath_WithTestGeneratedAndScriptPaths_ShouldCheckApplicationSourceOnly', () => {
    expect(isCheckedPath('src/lib/pages/x/Page.svelte')).toBe(true);
    expect(isCheckedPath('src/lib/foo.test.ts')).toBe(false);
    expect(isCheckedPath('src/lib/gql/graphql.ts')).toBe(false);
    expect(isCheckedPath('scripts/personNameRules.ts')).toBe(false);
  });
});
