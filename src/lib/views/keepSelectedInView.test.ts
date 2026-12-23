import { describe, expect, test } from 'bun:test';
import { EDGE_ROOM_PX, keepSelectedInView, scrollToShow } from './keepSelectedInView';

const strip = { left: 10, right: 364 };

describe('scrollToShow', () => {
  test('scrollToShow_WhenTheTabIsAlreadyWhole_ShouldMoveNothing', () => {
    expect(scrollToShow(strip, { left: 40, right: 100 })).toBe(0);
  });

  test('scrollToShow_WhenTheTabIsPastTheRightEdge_ShouldBringItInWithRoom', () => {
    expect(scrollToShow(strip, { left: 426, right: 480 })).toBe(480 - 364 + EDGE_ROOM_PX);
  });

  test('scrollToShow_WhenTheTabIsBeforeTheLeftEdge_ShouldBringItBackWithRoom', () => {
    expect(scrollToShow(strip, { left: -50, right: 20 })).toBe(-50 - 10 - EDGE_ROOM_PX);
  });

  test('scrollToShow_WhenTheTabIsWiderThanTheStrip_ShouldShowItsStart', () => {
    expect(scrollToShow(strip, { left: 100, right: 700 })).toBe(100 - 10 - EDGE_ROOM_PX);
  });
});

describe('keepSelectedInView', () => {
  const settle = () => new Promise((done) => setTimeout(done, 0));
  const strip = (itemLeft: () => number) => {
    const item = { getBoundingClientRect: () => ({ left: itemLeft(), right: itemLeft() + 60 }) };
    return {
      scrollLeft: 0,
      clientWidth: 354,
      querySelector: () => item,
      getBoundingClientRect: () => ({ left: 10, right: 364 }),
    };
  };

  test('keepSelectedInView_WhenDrawnAndWhenTheSelectionChanges_ShouldScrollTheStripToTheTab', async () => {
    let left = 426;
    const node = strip(() => left);
    const action = keepSelectedInView(node as unknown as HTMLElement, { activeId: 'notes', links: [] });
    await settle();
    expect(node.scrollLeft).toBe(426 + 60 - 364 + EDGE_ROOM_PX);

    left = -100;
    node.scrollLeft = 200;
    action.update({ activeId: 'approval', links: [] });
    await settle();
    expect(node.scrollLeft).toBe(200 - 100 - 10 - EDGE_ROOM_PX);
    action.destroy();
  });

  test('keepSelectedInView_WhenACountChangesAfterAHandScroll_ShouldLeaveTheStrip', async () => {
    const node = strip(() => 426);
    const action = keepSelectedInView(node as unknown as HTMLElement, { activeId: 'notes', links: [] });
    await settle();
    node.scrollLeft = 0;
    action.update({ activeId: 'notes', links: ['6'] });
    await settle();
    expect(node.scrollLeft).toBe(0);
  });
});
