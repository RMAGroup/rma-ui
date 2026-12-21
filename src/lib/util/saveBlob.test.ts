/// <reference types="bun" />
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { saveBlob } from './saveBlob';

// WHY: a server-side test run has no document, so it is a stand-in that records the anchors clicked.
const g = globalThis as Record<string, unknown>;
let savedDocument: unknown;
let revoked: string[] = [];
let anchors: Array<{ href: string; download: string; clicked: boolean }> = [];
const realCreate = URL.createObjectURL;
const realRevoke = URL.revokeObjectURL;

beforeEach(() => {
  savedDocument = g.document;
  revoked = [];
  anchors = [];
  URL.createObjectURL = () => 'blob:test/1';
  URL.revokeObjectURL = (url: string) => void revoked.push(url);
  g.document = {
    createElement: () => {
      const a = { href: '', download: '', clicked: false, click() { a.clicked = true; } };
      anchors.push(a);
      return a;
    },
    body: { appendChild: () => {}, removeChild: () => {} },
  };
});

afterEach(() => {
  if (savedDocument === undefined) delete g.document;
  else g.document = savedDocument;
  URL.createObjectURL = realCreate;
  URL.revokeObjectURL = realRevoke;
});

describe('saveBlob', () => {
  test('saveBlob_WithABlob_ShouldClickAnAnchorUnderItsNameAndRevokeAtOnce', () => {
    saveBlob(new Blob(['x']), 'report.xlsx');
    expect(anchors).toMatchObject([{ href: 'blob:test/1', download: 'report.xlsx', clicked: true }]);
    expect(revoked).toEqual(['blob:test/1']);
  });
});
