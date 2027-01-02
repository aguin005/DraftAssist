<p align="center">
  <img src="docs/app-icon.png" width="128" height="128" alt="DraftAssist app icon: a white football inside a yellow ring, on navy with an orange light in the corner">
</p>

<h1 align="center">DraftAssist</h1>

<p align="center">
  <b>Know who to draft when your pick comes up.</b><br>
  Free, no account, works on iPhone, Android and computers
</p>

<p align="center">
  <a href="https://aguin005.github.io/DraftAssist/"><b>Open the app: aguin005.github.io/DraftAssist</b></a>
</p>

DraftAssist tells you which available player to take, based on your draft position, your league's rules, your roster and what the teams picking before you need.

## Add it to your home screen

Put DraftAssist on your home screen and it opens full screen like any other app, with its own icon. Do this before you set up your league, because the home screen app keeps its own copy of everything you enter.

### iPhone and iPad

1. Open **[aguin005.github.io/DraftAssist](https://aguin005.github.io/DraftAssist/)** in **Safari**.
2. Tap the **Share** button.
   - **iOS 26 and later:** tap the **•••** button next to the address bar, then tap **Share**.
   - **iOS 18 and earlier:** tap the Share button in the toolbar (a square with an arrow pointing up).
3. Tap **Add to Home Screen**. If you don't see it, scroll down or tap **View More**.
4. If you see **Open as Web App**, leave it on. Tap **Add**.

The icon appears on your home screen as **DraftAssist**. Open it from there and tap **Set Up Your League**.

### Android

1. Open **[aguin005.github.io/DraftAssist](https://aguin005.github.io/DraftAssist/)** in **Chrome**.
2. Tap the **⋮** menu, then **Add to Home screen** or **Install app**.
3. Tap **Install**.

### Computer

- **Chrome or Edge:** click the install icon at the right end of the address bar, then **Install**.
- **Safari on a Mac:** choose **File > Add to Dock**.
- **Just a bookmark:** press **Ctrl+D**, or **Command+D** on a Mac.

### Good to know

- **Already set up your league in Safari?** The home screen app starts empty, so enter your league rules, targets and avoids again there.
- **The home screen app keeps your drafts safer.** Safari can erase a website's saved data after about a week without a visit. Apps on your home screen keep theirs, so a league you set up in July is still there on draft day.
- **Removing the app erases what is saved in it.** That includes your league rules, lists and past drafts. If the icon changes, you see the new one only after you remove the app and add it again.
- **You need a connection to open the app.** The latest rankings load each time.

## What it does

| Screen | What it is for |
|---|---|
| **Summary** | Your draft, your first rounds and price gaps. During a draft also your rings, and who should still be there at each coming pick |
| **Live** | Opens over everything when it is your turn. One player fills the screen, swipe for the next or pull up to compare them all |
| **Rounds** | A plan for every round, with the odds that each player reaches you |
| **Players** | Rankings for your league, price gaps, and your targets and avoids |
| **NFL** | Every NFL team with its QB1, WR1, WR2, TE, RB1, RB2, K and DEF, strongest team first. Players turn gray once they are drafted |
| **Team** | Your roster, rings and awards |
| **League** | What each rival still needs, and team strength so far |

Start a **Mock Draft** and the app plays the other managers. Start a **Real Draft** and you log each pick as it happens. Either one ends with a graded report.

Some things go faster with one slide of a finger. Each one shows itself the first time, and every one of them can also be done with plain taps:

- **Log a pick by its first letter.** While you log another team's pick, press a letter at the right edge, slide onto the player and let go. The letters are those of the last names still on the board, and the likeliest players of each letter come up first. Let go beside the names and nothing is logged.
- **Compare before you draft.** On your turn, pull the player in Live up, or tap the list button, and all the suggestions fold into one stack with their odds. Tap one or pull him down to open him. The **Draft** button names the player it will take.
- **Look ahead.** On **Summary** during a draft, slide along the coming picks and the players below drain as the chance drops that they are still there. Your own picks are yellow. The numbers are estimates, the same ones the rest of the app uses.

## How it looks

The app wears the colors of the player you are looking at, and sets his name as wide as the screen, like the plate on a jersey. The 32 club color pairs are in `app/clubs.js`, each adjusted so text stays readable. Player photos and team logos load from ESPN, or from Sleeper when ESPN has none. If a photo can't load, you see the player's position instead. White is for names and odds, green for value, blue for the bench, and yellow for the clock and what to tap next.

The controls that float over the page are liquid glass: the tab bar, the draft bar, the top buttons and the Live controls. Hold the tab bar and slide to move between tabs. It shrinks as you scroll down and grows back as you scroll up. Chrome also bends what passes behind the edges, while iPhones show the blur and light without the bending. The glass turns solid if your device is set to reduce transparency or raise contrast.

Sheets and Live slide back down when you close them, or pull them down by their top edge. In `app/app.js`, `leave()` and `pull()` do that, and every movement made by a script goes through `move()`, so Reduce Motion stops all of them. The letters, the stack and the lens that follow a finger are `letters()`, `deck` and `look`.

The typefaces are [Anybody](https://github.com/Etcetera-Type-Co/Anybody) and [Mona Sans](https://github.com/github/mona-sans), both under the SIL Open Font License, which is included in `app/fonts`.

## Where the numbers come from

`scripts/build_data.py` collects everything into `data/players.json`. It runs once a week, and every day from July to September. If a site is down, the last numbers from that site stay.

| Source | Used for |
|---|---|
| [Sleeper](https://sleeper.com) | Draft prices by scoring format, last season's stats, injuries |
| [FantasyPros](https://www.fantasypros.com) expert consensus, through [DynastyProcess](https://github.com/dynastyprocess/data) | Expert ranks. Long-term ranks count for less and are used until the new season's draft ranks arrive |
| [Fantasy Football Calculator](https://fantasyfootballcalculator.com) | Average draft position, once the new season opens |
| ESPN | Average draft position, once the new season opens. Unofficial feed |
| [ESPN Football Power Index](https://www.espn.com/nfl/fpi) | Order of the teams on the NFL screen: how many points better or worse each team is than an average one. Last season's ratings stay until ESPN posts new ones |

The order of players within a team, such as RB1 and RB2, follows their rank for your league. Sleeper's depth charts fill any spot the ranks leave open.

Photos and logos belong to ESPN, Sleeper, the NFL and its teams. The app links to them and this repository holds no copies.

## Every new season

The app moves to the next season by itself, as soon as Sleeper opens leagues for it and has prices. Your league rules, targets, avoids and past reports stay. Last season's draft and keepers are cleared, so add your new keepers before you draft.

Check one thing in early August: open the app, scroll to the bottom of **Summary** and read the **Rankings updated** line. During draft season it should say today or yesterday. If the rankings are late, the line turns yellow and says how many days old they are. In that case, open **Actions > Update rankings and site** in the repository. Tap **Enable workflow** if GitHub shows that button, then **Run workflow**. GitHub pauses scheduled jobs in a public repository that has had no activity for 60 days. The weekly update normally prevents that by saving new numbers.

## For developers

DraftAssist is plain HTML, CSS and JavaScript with no build step.

### Put it on GitHub Pages

1. In the repository on GitHub, open **Settings > Pages** and set **Source** to **GitHub Actions**.
2. Open **Actions > Update rankings and site** and tap **Run workflow**. Later runs happen by themselves.

### Work on it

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
- `app/app.js` and `app/app.css` hold the screens. Every color, type size, corner and fade is a named token at the top of `app/app.css`, so change it there.
- `app/glass.js` bends, lights and moves the liquid glass.
- `icons/` holds the home screen icons, and `docs/` holds the icon in this README.
- `og.png` is the picture people see when you share the link. It is made from `docs/share.html`, which explains how to redo it.
- `tests/polish.test.js` fails if a stray color, tiny text, a harsh fade or a missing link preview slips in.
- `tests/slide.test.js`, `tests/squeeze.test.js` and `tests/look.test.js` try the gestures by finger in a real browser. They need [Playwright](https://playwright.dev) and skip themselves without it.
- `mockups/` holds the three early layouts this app grew out of.
