# Daily Changes

**One jazz standard each day.** Open it again after rehearsal and you’ll get the same tune. Come back tomorrow and you’ll get a different one.

[Download the app](https://github.com/oguzcankoseoglu/daily-changes/archive/refs/heads/master.zip) · [See the tune list](standards.json) · [Sources and credits](SOURCES.md)

Unzip the download and open **index.html** in a browser. Keep the assets folder beside it. The practice tools work offline.

![Daily Changes showing a practice set for Butterfly with Charlie Parker on the cover](preview.webp)

## Play a set

1. **Pick your book.** The default rotation includes the 399 titles in Hal Leonard’s published song list for *The Real Book, Volume I, Sixth Edition* (C instruments). Use the index in your copy to find the chart. For an upcoming gig or a class, open **Repertoire** and paste your own set list, one tune per line.
2. **Choose 10, 20 or 30 minutes.** Start the timer to work through three exercises. The prompts change daily. **Listen** opens a YouTube search for the tune.
3. **Set the pulse.** Tap in a tempo or use the slider. Choose 3/4, 4/4 or clicks on beats 2 and 4. In backbeat mode the display counts every beat, including the silent first beat.
4. **Log practice.** Save a note and your tempo. You can update an entry for the same tune that day and export your full log as JSON. Your list and notes stay in this browser. Export them before clearing site data or moving the app.

For a group session, have everyone use the same list in the same order and the same local date. Trade four bars each, then see who can play the bridge in a second key.

## Why yesterday’s tune stays out

The picker removes duplicate titles, shuffles the list reproducibly, then steps through it by local calendar date. Every title gets a turn before the rotation starts again. No two adjacent days match, even at the boundary or when daylight saving time changes.

The browser also remembers yesterday’s actual pick when you edit the list. That check needs local storage. A custom list needs at least two distinct titles. Different spellings of a tune that are more than punctuation, case or accent changes count as separate titles.

## Command line

Use Node.js 22.18+ or 24+. No packages to install.

```sh
node random.ts
node random.ts --date 2027-01-15
node random.ts --list setlist.txt --yesterday "Blue Bossa"
```

The CLI uses the same rotation as the browser. It saves no state, so pass `--yesterday` when switching lists.

## Development

Edit the files in [src](src) and the [catalog](standards.json), then rebuild the checked-in page.

```sh
npm test
npm run build
node build.mjs --standalone
```

The last command produces **Daily-Changes.html**, a single portable copy with embedded fonts and photographs. The tests cover the full rotation, custom lists, time zones, date validation and the CLI.

[MIT license](LICENSE) for the code. See [credits](SOURCES.md) for the catalog, photos and typefaces.
