/// <reference types="bun" />
import { expect, mock, test } from 'bun:test';
import { render } from 'svelte/server';

// CONTRACT(Svelte): tests render on the server runtime, which writes no handler into the markup, so a stand-in
// Button keeps what StepMap gives it. `--isolate` keeps both stand-ins inside this file.
const buttons: { testid: string; onclick: () => void }[] = [];
mock.module('$lib/components/elements/Button.svelte', () => ({ default: (_: unknown, props: (typeof buttons)[number]) => void buttons.push(props) }));
const shown: unknown[] = [];
mock.module('$lib/views/pickThenShow', () => ({
  pickThenShow: (id: string, onpick: (id: string) => void) => {
    shown.push(id);
    onpick(id);
  },
}));

test('StepMap_WhenAStepIsPicked_ShouldGiveItsIdAndShowTheDetailOnlyThen', async () => {
  const { default: StepMap } = await import('./StepMap.svelte');
  const picked: string[] = [];
  const cells = { asker: { id: 'ask', title: 'Ask for it' }, checker: { id: 'check', title: 'Check it' } };
  const columns = [
    { id: 'asker', label: 'Asker', drawing: 'document' },
    { id: 'checker', label: 'Checker', drawing: 'tick' },
  ] as const;
  const rows = [{ id: 'first', label: 'First time', cells, result: 'It is there' }];
  const { body } = render(StepMap<'asker' | 'checker', string>, { props: { columns, resultLabel: 'Result', rows, selected: 'ask', onpick: (id) => picked.push(id) } });
  expect(body).toContain('It is there');
  expect(buttons).toHaveLength(2);
  expect([shown, picked]).toEqual([[], []]);

  buttons.find((b) => b.testid === 'step-check')!.onclick();
  expect([shown, picked]).toEqual([['check'], ['check']]);
});
