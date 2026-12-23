# Room 32

**[Play in your browser](https://oguzcankoseoglu.github.io/daily-changes/?v=7e5d9e1a62d1)** · [Tune catalog](standards.json) · [Sources and credits](SOURCES.md)

Open your fake book and play along with a piano, bass and drums. To hear it before opening a file, choose **Play a study**. The four original studies include swing, bossa nova and a ballad.

[![Lanterns on the Isar with the band following its chord chart](preview.webp)](https://oguzcankoseoglu.github.io/daily-changes/?v=7e5d9e1a62d1)

Room 32 keeps the original web address and saved charts. The hosted app checks for new builds when you return to the tab and periodically while it is visible. You can also use **Check for updates** at the bottom. Save your changes before choosing **Reload**.

## Rehearse a chart

1. **Open a PDF** or drop it on the page. A daily tune comes from the bookmarks or the page range. Use **Book setup** to skip covers, change the page step or paste an index, one entry per line like `45 All Blues`. Use the PDF page numbers.
2. **Check the draft** against your chart. The reader looks for chord symbols and bar lines. On an image-only page it runs text recognition locally. Where the reader detects a staff and measure boundaries, a **?** reserves a bar it could not read. Tap the question mark to select it in the editor and type the missing chords. Drums keep time through those gaps. Scans, handwriting, special fonts, repeats, accidentals and split measures often need correction. If the reader misses the chart, select **Edit chords** and type or paste the changes.
3. **Press Play** for a one-bar count-in. Tap a bar to start there, set the tempo, choose swing, bossa or ballad, and set 3/4 or 4/4. Mute the instrument you play. The transposition control shifts the accompaniment and grid together, keeping the original PDF visible.
4. **Loop the bridge.** In *Lanterns on the Isar*, set bars 17–24, turn off piano and comp for two passes. Hit **Hide chart** on the next pass. Bring back the piano and play a line through the changes. **Full tune** restores the whole loop.
5. **Save on device** remembers the page’s chords, style, tempo, meter and transposition. **Forget** removes that saved copy. Reopen the same PDF to recall a saved page. Practice notes and the JSON log export are separate.

### Writing changes

```text
Dm7 G7 | Cmaj7 | % | Em7 A7b9
Dm7 | G13 | C6/9 | G7/B
```

A vertical bar or newline starts a new measure. Space separates up to four chords in a bar. Use `%` for the preceding bar and `N.C.` for a rest. Enter repeated sections and alternate endings in playing order. Playback follows one page at a time, so paste a complete multi-page form into one editor to hear it continuously. Chord symbols drive the rhythm section. The app does not perform melody notation or interpret codas.

Use ← and → to turn pages, **F** to expand the score, **H** to practise from memory and **Esc** to exit the expanded view. Focus the score and press the space bar to play or stop.

### Books and privacy

Open a PDF of up to 300 MB and 10,000 pages in a recent browser. The app loads its PDF and recognition software from this site and processes the file in the tab. It never uploads the book. Browser storage holds book preferences, custom indexes, recent picks, notes and explicitly saved chord charts. Clear site data to erase them. **Listen** opens an external YouTube search for the selected title.

## Without a PDF

The daily rotation uses the 399 titles in the publisher’s song list for *The Real Book, Volume I, Sixth Edition* (C instruments). Supply your own copy for the music. **Repertoire** also accepts a set list. Choose guitar and piano, bass, drums, melody and voice or a full group. Work through a 10, 20 or 30 minute set. Try a click on beats 2 and 4 or let the metronome drop out while you trade fours.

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

Use Node.js 22.18+ or 24+. Run the following in the project directory and open [the local app](http://127.0.0.1:8000).

```sh
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1
```

The build produces `index.html` and copies the pinned PDF.js and OCR runtime files to `vendor/` for GitHub Pages. Edit [src](src) and rebuild before committing. For a portable copy, `node build.mjs --standalone` embeds the sample, core reader, worker, photographs and fonts in **Room-32.html**. Use the hosted build for scan recognition and full PDF font and image support.

[MIT license](LICENSE) for the application code. See [credits](SOURCES.md) for libraries, fonts and other assets.
