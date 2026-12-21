import { describe, expect, test } from 'bun:test';
import { codeAndName } from './codeAndName';
import { plainSpaces } from './separators';

describe('codeAndName', () => {
  test('codeAndName_WithCodeAndName_ShouldJoinThem', () => expect(codeAndName('ABC', 'Acme')).toBe('ABC\u00A0— Acme'));
  test('codeAndName_WithCodeAndName_ShouldNotBreakTheSpaceBeforeTheDash', () => {
    expect(codeAndName('ABC', 'Acme')).not.toContain(' —');
    expect(codeAndName('ABC', 'Acme').split(' ')).toEqual(['ABC\u00A0—', 'Acme']);
  });
  test('codeAndName_WithNonBreakingSpacesMadePlain_ShouldReadAsCodeDashName', () => {
    expect(plainSpaces(codeAndName('ABC', 'Acme'))).toBe('ABC — Acme');
  });
  test('codeAndName_WithBlankCode_ShouldShowJustTheName', () => expect(codeAndName('', 'Thailand')).toBe('Thailand'));
  test('codeAndName_WithWhitespaceCode_ShouldShowJustTheName', () => expect(codeAndName('  ', 'Thailand')).toBe('Thailand'));
  test('codeAndName_WithNullOrUndefinedCode_ShouldShowJustTheName', () => {
    expect(codeAndName(null, 'Thailand')).toBe('Thailand');
    expect(codeAndName(undefined, 'Thailand')).toBe('Thailand');
  });
});
