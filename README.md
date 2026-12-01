# ChronoGrid

A calendar and weekly timetable that installs on your iPhone's Home Screen and works offline.
Everything is stored on the device; nothing is sent anywhere.

**Live app:** https://gokuprasanna.github.io/chrono-grid-calendar-app/

## Put it on your iPhone

1. Open the link above in **Safari**.
2. Tap the **Share** button, then **Add to Home Screen**.
3. Launch ChronoGrid from the new icon. It opens full screen like a normal app and keeps working with no connection.

Data lives in that Home Screen app's own storage. Use **Settings → Backup** to export a copy
(save it to Files) or to move your calendar to another device.

## Features

- Month, week and day views; week start, 12/24-hour clock and weekends are configurable
- Events with notes, colours, all-day spans and repeats (daily / weekly on chosen days / monthly / yearly, with an optional end date)
- Weekly timetables (classes, shifts) on their own grid, optionally overlaid on the calendar
- Deadlines for papers, grants, reviews, assignments, exams and more: countdowns, priority, status and a submission link, flagged on the calendar and with reminders a week before, the day before and on the day
- Several calendars, each with its own events
- Reminders and a per-event focus timer while the app is open
- JSON backup and restore, with an optional weekly reminder

## Develop

```sh
npm install
npm run dev      # http://localhost:8080
npm run lint
npm run build    # production build + service worker in dist/
npm run preview  # serve dist/ locally
```

Stack: Vite, React 18, TypeScript, Tailwind, shadcn/ui, date-fns, vite-plugin-pwa.
The build uses relative paths (`base: "./"`) and no router, so the same `dist/` works on GitHub Pages,
any static host, or inside a native wrapper.

### Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`, which lints, builds and publishes to GitHub Pages.
One-time setup: in the repo's **Settings → Pages**, set **Source** to **GitHub Actions**.

### App icons

`public/icon.svg` is the source. Regenerate the PNGs after changing it:

```sh
npx pwa-assets-generator --preset minimal-2023 public/icon.svg
```

## Native iOS app later

The code is ready to be wrapped with [Capacitor](https://capacitorjs.com/) when you want an App Store / TestFlight build:

```sh
npm i @capacitor/core @capacitor/ios && npm i -D @capacitor/cli
npx cap init ChronoGrid com.example.chronogrid --web-dir dist
npm run build && npx cap add ios && npx cap open ios
```

The last step needs a Mac with Xcode, and installing on a phone beyond a 7-day dev build needs an
Apple Developer account. Switching reminders to `@capacitor/local-notifications` would let them fire while the app is closed.

### Known limits

- Reminders only fire while the app is open. True background alerts need the native wrapper or a push server.
- Editing a repeating event changes the whole series. There is no "this occurrence only" yet.
- In week and day views an event sits in the hour it starts; long events aren't drawn as tall blocks.
