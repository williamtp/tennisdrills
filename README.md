# 🎾 Tennis Star Training

A fun 10–20 minute daily tennis program for a 7-year-old red-ball player. It works on a phone, tablet or PC, and nearly every activity can be done **at home**.

## What's inside
- **Today**: a new plan every day with a weekly theme (Forehand Monday, Speedy Feet Tuesday, Backhand Wednesday, Bouncy Thursday, Rocket Serve Friday, Net Ninja Saturday, Game Day Sunday). You can choose 10, 15 or 20 minutes and Home or Court. 🔀 swaps one activity and 🎲 gives a new mix.
- **Training player**: an animated picture for each activity, a big countdown timer with beeps, simple steps, a coach tip, easier and harder versions, and an optional voice that reads the steps out loud.
- **Hand-picked videos** (🎬): 35 activities have one or two example videos that play inside the app. Each one comes from a checked publisher: tennis federations (LTA, USTA, Tennis Australia, Tennis Ireland), Judy Murray's Tennis at Home, named coaches, and Cosmic Kids Yoga or GoNoodle for the cool-down. Videos labelled "for grown-ups" are for the parent. The list, with the checks done, is in `js/videos.js`.
- **Records**: activities marked 🏅 ask for a score (for example, most bounces in a row). Personal records are tracked and charted.
- **Real-life rewards** 🎁: you set them up in ⚙️ Settings, for example 🍭 Pick your own snack every 10 training days (about 2 weeks) and 🎉 Yes Day every 20 training days (about a month). Her progress bars are on the Today screen, a celebration pops up when she earns one, and you tap "✓ Given" once she has it. The Progress tab keeps a history.
- **Motivation**: stars, levels (from 🐣 Little Racquet to 🏆 Grand Slam Champ), streaks, 19 badges and confetti.
- **Progress**: a calendar, totals, practice time by skill, and a red-ball skill checklist for parents to tick off.
- **Journal**: record or upload photos and videos to compare strokes over time, plus a training history with moods and notes.

All data stays **on the device** in the browser. No account, no server. Use ⚙️ → Export backup now and then. Photos and videos are not included in the backup.

## Run it on this PC
```powershell
cd D:\Code\TennisTrainning; python -m http.server 8123
```
Then open http://localhost:8123 in your browser.

## Put it on a phone (recommended)
Host the folder on any free static web host, for example GitHub Pages or Netlify Drop (drag the folder onto app.netlify.com/drop). Open the link on the phone, then choose **Add to Home Screen**. It then opens like an app and works offline on court.

Progress is saved separately in each browser and on each device. Pick one device as "the tennis phone", or move data between devices with Export/Import.

## Customising
- Activities, weekly themes, levels, badges and the skill checklist are all in `js/drills.js`.
- After changing files, bump `VERSION` in `sw.js` so phones pick up the update.
"# tennisdrills" 
