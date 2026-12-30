# Rhythma

A private cycle tracker that helps you plan life around your rhythm — events and rest. Data stays on the phone. No account.

This is not a fertility app. The focus is logging your cycle and adapting your calendar to the current phase.

**New agents / LLMs:** start with [`CONTEXT.md`](CONTEXT.md) — full project briefing to work from zero.

## Free

- Record your period from Today, or confirm a date on the year calendar
- Week and year calendars for recorded and forecasted period days (9 months visible, scroll for the rest)
- Today cards: cycle status, this week, selected day, and phase context
- Phase name on Today (`Menstrual phase`, `Follicular phase`, `Ovulatory phase`, `Luteal phase`)
- **Predicted** labels for forecast cycle day and ovulation past the open logged cycle
- **Calendar sync** for events from the iPhone Calendar (including Google if added in iOS Calendar settings)
- Optional ovulation marks on the calendars
- **Sources & Methodology** — how estimates work + PubMed / NCBI / ACOG citations in **Settings** (no purchase required); ⓘ on key estimates
- Theme switch: Light / Dark
- English and Ukrainian, based on the phone language

## Rhythma Plus

Monthly or yearly subscription (`app.rhythma.cycle.plus.monthly` / `app.rhythma.cycle.plus.yearly`). App Store `production` builds ship with subscribe UI and monetization on (`EXPO_PUBLIC_IAP_PLUS=1`, `EXPO_PUBLIC_MONETIZATION=1`): first logged cycle is free, then Plus locks until purchase or Restore.

- **Cycle insight** — short phase and hormone context
- **Schedule insight** — plan and activity fit when Calendar sync is on (with a Review link into Apple Calendar when helpful); CTA to connect the calendar when sync is off
- **Energy curve** — compact sparkline; tap for energy with estrogen and progesterone (axes: High/Low + phase names)

## Builds

- `production` — App Store. Rhythma Plus **monthly or yearly subscription** + Restore; monetization on (free first cycle, then paywall). No Free / Plus QA switch for App Store installs.
- `testflight` — same product bits as production, with an explicit Free / Plus switch (`EXPO_PUBLIC_PLAN_SWITCH=1`). Use this profile for QA: runtime TestFlight detection is unreliable on modern iOS, so a production-profile build installed via TestFlight may still show the paywall instead of the switch.
- `plus` — alias of `production` (IAP already on).
- `preview` / `internal` — Free / Plus switch via env.
- Local Expo (`__DEV__`) also shows the Free / Plus switch.

```bash
npm install
npx expo start
```

```bash
npm test
npx tsc --noEmit
```

```bash
# App Store (includes Rhythma Plus IAP)
npx eas-cli build --platform ios --profile production --auto-submit --non-interactive
```

## Support

- [Support page](docs/support.md) · [GitHub Pages](https://iulianaiagodka.github.io/Rhythma/)
- [Privacy policy](docs/privacy.md)
- Email: [iuliana.iagodka@gmail.com](mailto:iuliana.iagodka@gmail.com)

## Privacy

Cycle data is stored locally with AsyncStorage. Calendar sync is used only when enabled. iOS requires **Full Access** to read existing events (EventKit has no read-only permission; Write Only cannot read). Rhythma only reads on-device and does not create or change events.

## iOS

Bundle ID: `app.rhythma.cycle`  
App Store Connect: `6802549751`  
iPhone only (iPad is off for now)

### iOS Home Screen widget

The small/medium Rhythma widget displays estimated cycle day and phase, plus today's upcoming event count. Enable it in Rhythma Settings, then long-press the iPhone Home Screen → Edit → Add Widget → Rhythma. Event titles/times are a separate, off-by-default setting. Disabling the widget overwrites its shared timeline; disabling calendar sync removes the agenda. The widget updates from the app on opening, edits and calendar refresh, clears elapsed events and refreshes the estimated cycle day on scheduled entries; after midnight it asks you to open Rhythma for current calendar events. Cycle estimates expire after a week without opening the app. No network, account, calendar identifiers, notes or cycle history is sent to the widget.

Requires a native iOS build (not Expo Go). The Expo config plugin adds app extension `app.rhythma.cycle.ExpoWidgetsTarget` and App Group `group.app.rhythma.cycle` for both targets. Before the first signed EAS build, ensure the app group is registered and assigned to both identifiers in Apple Developer, and provision a distribution profile for the extension through EAS credentials. Subsequent builds can reuse the credentials. Do not disable capability sync to work around missing profiles. Check small/medium layouts on iPhone, calendar permission changes, enabling/disabling disclosure, data refresh, and overnight expiry in TestFlight.
