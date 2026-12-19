# Knife Rush

An offline 3D vegetable-chopping game for Android. Hold to chop, release to lift the knife over hurdles.

- 100 levels with stars, plus Endless mode
- 8 vegetables that are really sliced, each with its own inside
- 3 hurdles: steel tray, stones and a rolling belan
- 2x, 3x and 5x combos
- No ads, no login, no internet permission

## Get the APK

Every push to `main` builds it and saves it on the `apk` branch:
[Download Knife-Rush.apk](https://github.com/vishwarahulmailbox-stack/Knife-Rush/raw/apk/Knife-Rush.apk)

## Change the game

| File | What it holds |
| --- | --- |
| `game/src/levels.js` | Speed, length, vegetables and hurdles of each level |
| `game/src/veg.js` | Vegetable shapes, colours and insides |
| `game/src/world.js` | Track, kitchen, knife, hurdles, camera |
| `game/src/main.js` | Rules, score, screens |
| `game/src/audio.js` | Sounds and music |
| `android/` | Android app shell |

To play it in a browser: `cd game && npm ci && mkdir -p ../android/app/src/main/assets && npm run build`, then open `android/app/src/main/assets/index.html`.

## Signing

`android/app/test.keystore` is a test key, and it is public. Before a Play Store release, sign with a private key that is kept out of this repo.

# Play Box

A second, separate app in `khel-dabba/`: 12 small offline games in one APK, each with 100 levels, with Knife Rush built in.
[Download Play-Box.apk](https://github.com/vishwarahulmailbox-stack/Knife-Rush/raw/khel-dabba-apk/Play-Box.apk)

| Aim | Brain | Timing |
| --- | --- | --- |
| Teer Kamaan (archery) | Jodi (memory pairs) | Knife Rush |
| Nishana (shooting stall) | Ginti Rush (quick maths) | Chakri (knife throw) |
| Gulel (slingshot) | Rang Dhoka (colour trap) | Mithai Tower (stacking) |
| Bubble Pop | Zero Kaata (XO, 1 or 2 players) | Gaadi Race (car racing) |

Each game is one file, `khel-dabba/src/g-*.js` (the brain games share `g-mind.js`). `games.js` lists them, and `level.js` holds the one difficulty curve they all follow: easy to medium over levels 1-10, then steadily harder to level 100.
To build the pages: `(cd game && npm ci) && cd khel-dabba && npm ci && npm run build`.
