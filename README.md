# Ember · Personal planner

**React · TypeScript · Firebase Authentication · Cloud Firestore**

Ember brings a weekly calendar, habit tracker and yearly goal simulator into one responsive dashboard. I built it to keep my study schedule and daily routines in sync across my laptop, phone and tablet.

### Try it locally

With Node.js 22.17 or later, run the following from the project root.

```sh
npm install
npm run demo
```

Open [the demo](http://127.0.0.1:8080/demo.html). It uses sample data in memory and resets on reload. No Google account or Firebase project is required.

- Enter **DSA practice every Mon Wed Fri 7pm** in Quick capture. Check the repeating blocks in Week.
- Check off a task and open the score ring to see how completed goals affect the day.
- Open **2027** and change the number of study days per week. The projection changes independently of recorded activity.

### How it works

The parser in [model.ts](src/model.ts) converts dates, times and weekday patterns into calendar entries. A skipped occurrence is stored separately so the rest of a repeating schedule survives edits. The same model calculates streaks and daily scores for the year grid.

The Firebase build listens for changes under each signed-in user's entries collection. Writes update individual records in batches. Concurrent edits to different records can coexist. The latest write wins for the same record.

### Tests

Run `npm test` to check year boundaries, recurring events, scheduling, streaks and scoring.

### Deploy your own private planner

1. Create a dedicated Firebase project, register a web app, enable Google sign-in and create the default Cloud Firestore database in production mode.
2. Run `npm install` and `npm run build`. Firebase Hosting supplies the web configuration at runtime.
3. Review [rules.template](rules.template). On Windows run `.\Deploy.ps1` from PowerShell and enter your project ID and exact Google email. The script replaces the project's Hosting release and Firestore rules.
4. Sign in on two devices and verify that a completed task syncs.

The login page and sample demo are public. The rules restrict planner data to the configured Google account and matching user ID. Keep generated rules, credentials and exports outside version control.
