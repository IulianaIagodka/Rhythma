import { cycleStatus, isPredictedCycleDate, type StoredData } from './cycle';
import { addDays, parseISODate, toISODate, type Language } from './dates';
import type { CalendarItem } from './calendarItems';

export type WidgetProps = {
  enabled: boolean;
  heading: string;
  cycle: string;
  phase: string;
  agenda: string;
  lines: string[];
};

export type WidgetEntry = { date: Date; props: WidgetProps };

export function hiddenWidget(language: Language): WidgetProps {
  return {
    enabled: false, heading: 'Rhythma', cycle: '', phase: '',
    agenda: language === 'uk' ? 'Налаштуйте віджет у Rhythma' : 'Set up the widget in Rhythma',
    lines: [],
  };
}

const phases = {
  uk: { menstrual: 'Менструальна', follicular: 'Фолікулярна', ovulatory: 'Овуляторна', luteal: 'Лютеїнова' },
  en: { menstrual: 'Menstrual', follicular: 'Follicular', ovulatory: 'Ovulatory', luteal: 'Luteal' },
};

export function widgetTimeline(data: StoredData, events: CalendarItem[], language: Language, now: Date, calendarReady: boolean): WidgetEntry[] {
  if (!data.settings.widgetEnabled) return [{ date: now, props: hiddenWidget(language) }];
  const currentDay = toISODate(now);
  const uk = language === 'uk';

  const snapshot = (date: Date, showEvents: boolean): WidgetProps => {
    const day = toISODate(date);
    const status = cycleStatus(day, data.periodStarts, data.settings);
    const calendarAvailable = data.settings.calendarSync && calendarReady && showEvents;
    const upcoming = calendarAvailable
      ? events.filter((event) => event.day === day && (event.allDay || (event.endMs ?? event.startMs) >= date.getTime())).sort((a,b) => a.startMs - b.startMs)
      : [];
    const detailLines = data.settings.widgetEventTitles
      ? upcoming.slice(0, 3).map((event) => {
        const time = event.allDay ? (uk ? 'Весь день' : 'All day') : new Date(event.startMs).toLocaleTimeString(uk ? 'uk-UA' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
        return time + ' · ' + event.title.replace(/\s+/g,' ').trim().slice(0, 52);
      }) : [];
    return {
      enabled: true, heading: 'Rhythma',
      cycle: status.cycleDay === null ? (uk ? 'Додайте цикл' : 'Log a cycle') : (isPredictedCycleDate(day, data.periodStarts) ? '≈ ' : '') + (uk ? 'День ' : 'Day ') + status.cycleDay,
      phase: status.phase ? phases[language][status.phase] + (uk ? ' · оцінка' : ' · estimate') : '',
      agenda: !data.settings.calendarSync ? (uk ? 'Календар вимкнено' : 'Calendar off') :
        !calendarAvailable ? (uk ? 'Відкрийте для оновлення' : 'Open to refresh events') :
        uk ? 'Подій попереду: ' + upcoming.length : 'Upcoming events: ' + upcoming.length,
      lines: detailLines,
    };
  };

  const entries: WidgetEntry[] = [{ date: now, props: snapshot(now, true) }];
  // As each timed event finishes, remove it from today's agenda without a foreground launch.
  const dayEnd = parseISODate(addDays(currentDay, 1)).getTime();
  if (data.settings.calendarSync && calendarReady) {
    const boundaries = [...new Set(events.filter(e => e.day === currentDay && !e.allDay)
      .map(e => (e.endMs ?? e.startMs) + 1)
      .filter(ms => ms > now.getTime() && ms < dayEnd))].sort((a,b) => a-b).slice(0, 30);
    for (const ms of boundaries) entries.push({ date: new Date(ms), props: snapshot(new Date(ms), true) });
  }
  // Tomorrow's estimates stay available, but calendar data is never carried across midnight.
  // Expire the cycle estimate after a week to avoid indefinitely showing stale information.
  for (let offset = 1; offset <= 7; offset++) {
    const date = parseISODate(addDays(currentDay, offset));
    entries.push({ date, props: offset === 7 ? hiddenWidget(language) : snapshot(date, false) });
  }
  return entries;
}
