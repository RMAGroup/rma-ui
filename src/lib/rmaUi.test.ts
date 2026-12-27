/// <reference types="bun" />
import { afterEach, describe, expect, test } from 'bun:test';
import { render } from 'svelte/server';
import { configureRmaUi, rmaUi } from './rmaUi';
import { configureRmaUiForTests } from './testing/rmaUiForTests';
import { READ_ONLY_NOTICE } from './auth/buttonGate';
import Button from './components/elements/Button.svelte';
import Link from './components/elements/Link.svelte';
import PersonName from './components/person/PersonName.svelte';
import DataTableCell from './components/layout/DataTableCell.svelte';
import AppPersonName from '../testFixtures/AppPersonName.svelte';
import AppCell from '../testFixtures/AppCell.svelte';

const save = (props: Record<string, unknown> = {}) =>
  render(Button, { props: { operationName: 'saveShipment', ...props } as never }).body;

afterEach(() => configureRmaUiForTests());

describe('configureRmaUi', () => {
  test('configureRmaUi_WithNoAccess_ShouldHideEveryGatedButton', () => {
    configureRmaUi({});
    expect(save()).not.toContain('<button');
    expect(render(Button, { props: { ungated: true } }).body).toContain('<button');
  });

  test('configureRmaUi_WithOneSection_ShouldKeepTheOtherDefaults', () => {
    configureRmaUi({ display: { copyOnClick: true } });
    expect(rmaUi().display).toEqual({ copyOnClick: true, tableNamesShort: false });
    expect(rmaUi().router.href('/shipments/:id', { params: { id: '7' }, search: { tab: 'legs' } })).toBe('/shipments/7?tab=legs');
  });
});

describe('Button', () => {
  test('Button_WhenAccessAllowsTheOperation_ShouldDrawIt', () => {
    configureRmaUiForTests({ access: { canPerform: (op) => op === 'saveShipment' } });
    expect(save()).toContain('<button');
    expect(render(Button, { props: { operationName: 'deleteShipment' } as never }).body).not.toContain('<button');
  });

  test('Button_OnAReadOnlyApp_ShouldDisableAMutatingButtonWithTheNotice', () => {
    configureRmaUiForTests({ app: { readOnlyMode: () => true } });
    const out = save({ disabledWhenReadOnly: true });
    expect(out).toContain('disabled');
    expect(out).toContain(READ_ONLY_NOTICE);
  });

  test('Button_AfterAnActionOnTheRecord_ShouldDisableWithTheAppNotice', () => {
    configureRmaUiForTests({ access: { afterAction: { locked: true, notice: 'Refreshing the shipment' } } });
    const out = save();
    expect(out).toContain('disabled');
    expect(out).toContain('Refreshing the shipment');
  });

  test('Button_OnARecordThatBlocksItsOperation_ShouldDisableOnlyThatOneWithTheReason', () => {
    configureRmaUiForTests({
      access: { canPerform: () => true, recordBlock: (op) => (op === 'saveShipment' ? 'This shipment is locked.' : undefined) },
    });
    expect(save()).toContain('disabled');
    expect(save()).toContain('This shipment is locked.');
    expect(render(Button, { props: { operationName: 'unlockShipment' } as never }).body).not.toContain('disabled');
    expect(render(Button, { props: { ungated: true } }).body).not.toContain('disabled');
  });
});

describe('Link', () => {
  test('Link_WithAnAppRouter_ShouldBuildTheHrefThroughIt', () => {
    configureRmaUiForTests({ router: { href: (path, o) => `/app${path.replace(':id', o?.params?.id ?? '')}` } });
    const out = render(Link, { props: { path: '/shipments/:id', params: { id: '42' }, text: 'S42', hash: 'legs' } as never }).body;
    expect(out).toContain('href="/app/shipments/42#legs"');
  });

  test('Link_WhenTheRouterCannotOpenThePage_ShouldDrawPlainText', () => {
    configureRmaUiForTests({ router: { canOpen: () => false } });
    const out = render(Link, { props: { path: '/settings', text: 'Settings' } as never }).body;
    expect(out).not.toContain('<a');
    expect(out).toContain('Settings');
  });
});

describe('PersonName', () => {
  test('PersonName_WithoutAnAppComponent_ShouldDrawPlainText', () => {
    const out = render(PersonName, { props: { id: 3, name: 'Arunroje Phong', short: true } }).body;
    expect(out).toContain('Arunroje P.');
    expect(out).not.toContain('<a');
  });

  test('PersonName_WithAnAppComponent_ShouldDrawItInstead', () => {
    configureRmaUiForTests({ components: { PersonName: AppPersonName } });
    expect(render(PersonName, { props: { id: 3, name: 'Arunroje Phong' } }).body).toContain('class="app-person"');
  });
});

describe('DataTableCell', () => {
  test('DataTableCell_WithAnAppCell_ShouldDrawTheAppComponent', () => {
    configureRmaUiForTests({
      components: { AppDataTableCell: AppCell as never, hasAppCell: (col) => 'transportMode' in col },
    });
    const col = { key: 'mode', header: 'Mode', transportMode: true };
    const out = render(DataTableCell, { props: { col: col as never, row: { mode: 'FTL' } } }).body;
    expect(out).toContain('<b class="app-cell">FTL</b>');
  });
});
