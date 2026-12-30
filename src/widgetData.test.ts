import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { defaultSettings } from './cycle';
import type { CalendarItem } from './calendarItems';
import { widgetTimeline } from './widgetData';

const now = new Date(2026, 11, 30, 10);
const start = new Date(2026, 11, 30, 11).getTime();
const end = new Date(2026, 11, 30, 12).getTime();
const item: CalendarItem = {
  id: 'secret-id', title: 'Private appointment', day: '2026-12-30',
  kind: 'event', activity: 'event', allDay: false, startMs: start, endMs: end,
};
const data = { periodStarts: ['2026-12-20'], settings: defaultSettings() };
describe('Home Screen widget timeline', () => {
  it('conceals all personal data by default', () => {
    const entries = widgetTimeline(data, [item], 'en', now, true);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].props.enabled, false);
    assert.equal(entries[0].props.cycle, '');
    assert.equal(entries[0].props.lines.length, 0);
    assert(!JSON.stringify(entries).includes('Private appointment'));
  });
  it('shows cycle and upcoming count after opt-in, but not title or id', () => {
    const enabled = { ...data, settings: { ...data.settings, widgetEnabled: true } };
    const entries = widgetTimeline(enabled, [item], 'en', now, true);
    assert.equal(entries[0].props.cycle, 'Day 11');
    assert.equal(entries[0].props.agenda, 'Upcoming events: 1');
    assert(!JSON.stringify(entries).includes('Private appointment'));
    assert(!JSON.stringify(entries).includes('secret-id'));
    assert.equal(entries[1].props.agenda, 'Upcoming events: 0');
    assert.equal(entries.at(-1)?.props.enabled, false);
  });
  it('labels predicted cycle days as estimates', () => {
    const predicted = { ...data, periodStarts: ['2026-10-01'], settings: { ...data.settings, widgetEnabled: true } };
    assert.match(widgetTimeline(predicted, [], 'en', now, false)[0].props.cycle, /^≈ Day /);
  });
  it('shows titles only if separately opted in and removes them after event end', () => {
    const enabled = { ...data, settings: { ...data.settings, widgetEnabled: true, widgetEventTitles: true } };
    const entries = widgetTimeline(enabled, [item], 'en', now, true);
    assert(entries[0].props.lines[0].includes('Private appointment'));
    assert.equal(entries[1].props.lines.length, 0);
    assert(!JSON.stringify(entries.slice(1)).includes('Private appointment'));
    for (const ready of [false, true]) {
      const withheld = widgetTimeline({ ...enabled, settings: { ...enabled.settings, calendarSync: false } }, [item], 'en', now, ready);
      assert(!JSON.stringify(withheld).includes('Private appointment'));
    }
    assert(!JSON.stringify(widgetTimeline(enabled, [item], 'en', now, false)).includes('Private appointment'));
  });
});
