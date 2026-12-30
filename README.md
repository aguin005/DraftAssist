# DraftAssist

A phone app for fantasy football drafts. It tells you which available player to take, based on your draft position, your league's rules, your roster and what the teams picking before you need.

It is plain HTML, CSS and JavaScript with no build step, made for GitHub Pages.

## What it does

| Screen | What it is for |
|---|---|
| **Summary** | Your draft, your first rounds, price gaps, and your rings during a draft |
| **Live** | Opens over everything when it is your turn. One player fills the screen, swipe for the next |
| **Rounds** | A plan for every round, with the odds that each player reaches you |
| **Players** | Rankings for your league, price gaps, and your targets and avoids |
| **Team** | Your roster, rings and awards |
| **League** | What each rival still needs, and team strength so far |

Start a **Mock Draft** and the app plays the other managers. Start a **Real Draft** and you log each pick as it happens. Either one ends with a graded report.

## How it looks

The app wears the colours of the player you are looking at, and sets his name as wide as the screen, like the plate on a jersey. The 32 club colour pairs are in `app/clubs.js`, each adjusted so text stays readable. White is for names and odds, green for value, blue for the bench, and yellow for the clock and what to tap next.

The typefaces are [Anybody](https://github.com/Etcetera-Type-Co/Anybody) and [Mona Sans](https://github.com/github/mona-sans), both under the SIL Open Font License, which is included in `app/fonts`.

## Put it on your phone

1. In the repository on GitHub, open **Settings, Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions, Update rankings and site** and tap **Run workflow**. Later runs happen by themselves.
3. On your phone, open the site, then use **Share, Add to Home Screen**.

Your rules, lists and drafts are saved on the device you use. The Home Screen app and the browser keep separate copies, so set up your league in the one you will draft with.

## Where the numbers come from

`scripts/build_data.py` collects everything into `data/players.json`. It runs once a week, and every day from July to September. If a site is down, the last numbers from that site stay.

| Source | Used for |
|---|---|
| [Sleeper](https://sleeper.com) | Draft prices by scoring format, last season's stats, injuries |
| [FantasyPros](https://www.fantasypros.com) expert consensus, through [DynastyProcess](https://github.com/dynastyprocess/data) | Expert ranks. Long-term ranks count for less and are used until the new season's draft ranks arrive |
| [Fantasy Football Calculator](https://fantasyfootballcalculator.com) | Average draft position, once the new season opens |
| ESPN | Average draft position, once the new season opens. Unofficial feed |

## Work on it

```bash
python3 -m http.server 8000
```

```bash
node --test "tests/*.test.js"
```

```bash
python3 scripts/build_data.py
```

- `app/engine.js` holds the draft logic: rankings, odds, advice, rival needs, alerts and the report.
- `app/app.js` and `app/app.css` hold the screens.
- `mockups/` holds the three early layouts this app grew out of.
