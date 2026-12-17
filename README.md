# SoccerTO

A free football game that runs in the browser. Spin the wheel, take one skill from each player, build a footballer out of nine parts and play 11 v 11 matches in a career that can reach the top of Europe.

![SoccerTO](og.png)

- **Timing bar:** hold to shoot or dribble, release in the green. The width of the green zone is the number you got from the wheel.
- **On fire:** three greens in a row raise every stat by 15 for 15 seconds.
- **Tasks:** every position has three required tasks per match.
- **Offside** works for you, your teammates and the opponents.
- **Clutch Time:** the last 30 seconds of a close match are faster and louder.
- **Seven languages:** English, Italian, Spanish, Turkish, Portuguese, German, French.

## Run it

No installation, no build step, no libraries. Open `index.html` in a browser.

## Publish it

**GitHub Pages:** upload everything in this folder to the root of a repository, then choose Settings > Pages > Deploy from a branch > `main` and `/ (root)`.

Any static host works too. After publishing, replace `https://YOUR-SITE/` in `index.html` with the real address (two places), so that LinkedIn and other sites show the preview picture.

## Controls

| Key | Action |
|---|---|
| WASD or arrows | Run |
| Space | Hold, release in the green: shoot |
| E | Hold, release in the green: dribble. Without the ball: tackle |
| J | Pass, or call for the ball |
| K | Through ball |
| Shift | Sprint |
| T | Fast forward |
| Esc | Pause |

On phones there is a stick and buttons. You can also draw the ball into the goal with a finger or the mouse.

## Files

| File | What it does |
|---|---|
| `js/i18n.js`, `js/lang/` | Languages |
| `js/names.js` | All player, club, league and cup names |
| `js/data.js` | Ratings, positions, clubs, challenge ladder |
| `js/luck.js` | Weights of the wheel |
| `js/meter.js` | Timing bar and fire mode |
| `js/missions.js` | Required tasks and coach instructions |
| `js/ai.js` | Teammates, opponents and goalkeepers |
| `js/match.js` | Match engine |
| `js/sprites.js`, `js/render.js` | Pixel drawing and camera |
| `js/audio.js`, `js/sound.js` | Sounds and music made by code |
| `js/play.js` | Match screen and controls |
| `js/app.js` | Pages, career, saving |

To add a language, copy a file in `js/lang/`, translate the right-hand side, add a `<script>` line in `index.html` and an entry in `DP.LANGS`.

## About

Made by two computer engineering students with the help of artificial intelligence tools such as Claude and Gemini.

All clubs, leagues and cups in this game are invented. Player names are invented too, and some are playful puns.

SoccerTO is an independent student project. It is not connected with, endorsed by or sponsored by any player, club, league, federation, broadcaster, game publisher or AI company. The full legal notes are on the About page of the game.

Fonts: Jersey 10, Jersey 25 and Barlow, SIL Open Font License 1.1, see `fonts/OFL-*.txt`.
