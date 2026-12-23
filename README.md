# Room 32

**[Play in your browser](https://oguzcankoseoglu.github.io/daily-changes/?v=80fa9b70e8fa)** · [Tune catalog](standards.json) · [Sources and credits](SOURCES.md)

Open a chart and press **Play**. The piano, bass and drums count you in and follow the changes. No account or download.

[![Playing Autumn Leaves in G minor with the first bar highlighted](preview.webp)](https://oguzcankoseoglu.github.io/daily-changes/?v=80fa9b70e8fa#autumnleaves)

## Try a chorus

Open [*Autumn Leaves*](https://oguzcankoseoglu.github.io/daily-changes/?v=80fa9b70e8fa#autumnleaves) and switch off the piano. Try comping along on guitar. Select **B** to loop the bridge, or try **Loop bars 5–12** to connect the minor and major progressions. Tap any bar to start there. **Full tune** brings the whole form back.

The default rotation has [20 standards](REPERTOIRE.md) with editable practice changes. The composer, a suggested recording and a short exercise accompany each tune. The band plays synthesized accompaniment. The charts contain harmony only and can differ from a recording or a printed edition.

- **Copy tune link** lets your bandmates open the same standard. The link leaves out your edits, files and practice notes.
- **Transpose** shows the concert key for each built-in chart and moves the band and changes together. **Written part** shifts only the displayed chords for a B♭, E♭ or F instrument.
- **Exercises** offers timed sets for guitar and piano, bass, drums, melody and voice or a group. In **Metronome**, put the click on 2 and 4 or let it drop out for four bars.
- **Tunes → Change the daily rotation** switches to your own set list or the 399-title publisher index for *The Real Book, Volume I, Sixth Edition*. Entries marked **Title only** need your book or your own changes. Search also works by composer or recording artist for the 20 arrangements.

## Play your own fake book

1. **Open a PDF** or drop it on the page. A daily tune comes from the bookmarks or the page range. Use **Book setup** to skip covers, change the page step or paste an index, one entry per line like `45 All Blues`. Use the PDF page numbers.
2. **Check the draft** against your chart. The reader looks for chord symbols and bar lines. On an image-only page it runs text recognition locally. Where the reader detects a staff and measure boundaries, a **?** reserves a bar it could not read. Tap the question mark to select it in the editor and type the missing chords. Drums keep time through those gaps. Scans, handwriting, special fonts, repeats, accidentals and split measures often need correction. If the reader misses the chart, select **Edit chords** and type or paste the changes.
3. **If a page is hard to read**, open **Play a standard alongside this page**. Choose a matching arrangement and press **Use chart**. You can play the trio with the printed score still in view. Check the key and form first. This leaves your saved chart alone until you choose **Save on device**.
4. **Press Play** for a one-bar count-in. Tap a bar to start there, set the tempo, choose swing, bossa or ballad, and set 3/4 or 4/4. Mute the instrument you play. The transposition control shifts the accompaniment and grid together, keeping the original PDF visible.
5. **Practise from memory.** Select the bars you want to loop, turn off the instrument you play and press **Hide chart**. Bring the score back to check where you landed.
6. **Save on device** remembers the page’s chords, style, tempo, meter and transposition. **Forget** removes that saved copy. Reopen the same PDF to recall a saved page. Practice notes and the JSON log export are separate.

### Writing changes

```text
Dm7 G7 | Cmaj7 | % | Em7 A7b9
Dm7 | G13 | C6/9 | G7/B
```

A vertical bar or newline starts a new measure. Space separates up to four chords in a bar. Use `%` for the preceding bar and `N.C.` for a rest. Enter repeated sections and alternate endings in playing order. Playback follows one page at a time, so paste a complete multi-page form into one editor to hear it continuously. Chord symbols drive the rhythm section. The app does not perform melody notation or interpret codas.

Use ← and → to turn pages, **F** to expand the score, **H** to practise from memory and **Esc** to exit the expanded view. Focus the score and press the space bar to play or stop.

### Books and privacy

Open a PDF of up to 300 MB and 10,000 pages in a recent browser. Embedded page images over 24 megapixels can be skipped. For unusually large scans, downsample a copy first. Each chart supports up to 512 bars and 16,000 characters. The app loads its PDF and recognition software from this site and processes the file in the tab. It never uploads the book. Browser storage holds book preferences, custom indexes, recent picks, notes and explicitly saved chord charts. Clear site data to erase them. **Find this recording on YouTube** opens an external search with the tune and recording credit.

## Why yesterday’s tune stays out

The picker removes duplicate titles, shuffles the list reproducibly, then steps through it by local calendar date. Every title gets a turn before the rotation starts again. No two adjacent days match, even at the boundary or when daylight saving time changes.

Shuffle skips yesterday’s daily tune, even on a fresh browser. You can still select it by name. When you edit the list, the browser checks yesterday’s actual pick. That check needs local storage. A custom list needs at least two distinct titles. Different spellings of a tune that are more than punctuation, case or accent changes count as separate titles.

## Command line

Use Node.js 22.18+ or 24+. No packages to install.

```sh
node random.ts
node random.ts --date 2027-01-15
node random.ts --list setlist.txt --yesterday "Blue Bossa"
```

The CLI uses the same picker as the browser’s 399-title index. It saves no state, so pass `--yesterday` when switching lists.

## Development

Use Node.js 22.18+ or 24+. Run the following in the project directory and open [the local app](http://127.0.0.1:8000).

```sh
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1
```

The build produces `index.html` and copies the pinned PDF.js and OCR runtime files to `vendor/` for GitHub Pages. Edit [src](src) and rebuild before committing. For a portable copy, `node build.mjs --standalone` embeds the practice charts, core reader, worker and fonts in **Room-32.html**. Use the hosted build for scan recognition and full PDF font and image support.

The build hashes the inline module for the page’s Content Security Policy. Rebuild the page after editing the sources.

The hosted page checks for updates when the tab regains focus and every five minutes. **Check for updates** also works on demand. Save any edits before choosing **Reload**.

[MIT license](LICENSE) for the application code. See [credits](SOURCES.md) for libraries, fonts and other assets.
