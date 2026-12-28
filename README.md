# Mesai Takip: work hours and overtime tracker

A phone-first web app (PWA) for logging daily work hours. The interface is in Turkish.

[Open the app](https://khattab-mesai-seven.vercel.app)

## What it does

- **Daily entry:** start and end time, location and kilometres.
- **Overtime:** on weekdays, time outside 08:00-18:00 counts as overtime. On weekends and public holidays, every hour does.
- **Calendar and monthly report**, with export to PDF and Excel.
- **Turkish public holidays** are filled in, and you can edit them.
- **Backups:** automatic copies on the device, and a file you can share or restore.
- **Optional reminder:** a push notification on weekday evenings.

## Where the data lives

Work entries stay in the browser (IndexedDB) and are never sent to a server. If the reminder is on, the server stores only that device's push subscription.

## Run it

```sh
npm install
npm run dev
npx playwright test   # browser tests
```

React, TypeScript, Vite, Tailwind CSS, Dexie, Workbox. Hosted on Vercel.

### Environment variables (reminders only)

| Name | Use |
|---|---|
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Sign push messages |
| `CRON_SECRET` | Lets only Vercel's scheduler trigger the reminder |
| `VERCEL_API_TOKEN`, `VERCEL_TEAM_ID` | Save push subscriptions to the project's settings |

`VERCEL_PROJECT_ID` comes from Vercel's system environment variables.

### Known limit

Subscriptions are kept in an environment variable, so a new device gets reminders only after the next deployment. Two devices that sign up between deployments can overwrite each other. That is fine for one person's devices; more users would need a small database.
