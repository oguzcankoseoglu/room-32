# Room 32

Play a jazz standard with piano, bass and drums. Pick one of 20 tunes or open your own PDF fake book. You can mute your instrument, loop a phrase and take it through all 12 keys. Your book stays on your device.

[**Play Blue Bossa**](https://oguzcankoseoglu.github.io/room-32/?v=904d642e2b62#bluebossa) · [Today’s tune](https://oguzcankoseoglu.github.io/room-32/?v=904d642e2b62) · [Bring your own book](#play-your-own-fake-book) · [Repertoire](REPERTOIRE.md) · [Credits](SOURCES.md)

<a href="https://oguzcankoseoglu.github.io/room-32/?v=904d642e2b62#bluebossa">
<picture>
  <source media="(max-width: 640px)" srcset="screenshots/chart-mobile.webp">
  <img src="preview.webp" width="100%" alt="Room 32 playing Kenny Dorham’s Blue Bossa in C minor at 124 BPM. The current bar is highlighted in red.">
</picture>
</a>

## Try a chorus

Open [*Autumn Leaves*](https://oguzcankoseoglu.github.io/room-32/?v=904d642e2b62#autumnleaves) and switch off the piano. Comp on guitar with the bass and drums. Pick **B** for the bridge or **Select bars** and tap the ends of a phrase. **Full tune** brings the whole form back.

For a shorter workout, loop bars 1–4. Set **Choruses** to **12** and **Next chorus** to **Up a fourth**. Start in G minor and work through C minor, F minor and the other nine keys. Leave **Tempo step** on **Steady** until the voice leading feels comfortable. Then try adding two beats per minute on each pass.

The [20 standards](REPERTOIRE.md) have editable changes, a composer credit, a listening suggestion and a short exercise. The practice arrangements cover harmony only and can differ from your book. The trio plays [recorded notes and drum hits](SOURCES.md#acoustic-trio) with synthesized brushes. The synth can cover the whole band if the recordings are unavailable.

## On the stand

- **Set list** opens your repertoire on smaller screens. Search by title, composer or style, star a favourite or use **+** to add it to the set. Under **Set list**, move tunes with the up and down arrows. The left and right arrows take you through the set. Your book gets its own list of pages.
- **Play** starts at the top of the selected bars. Tap any bar to start there instead. Choose zero, one or two bars of count-in. **Repeat** keeps going until you stop. A numbered run ends after the last beat of the last chorus. Starting midway through the form counts as the first pass.
- **Mix** adjusts the piano, bass and drums independently. The three checkboxes mute individual parts. **Tap tempo** sets the starting speed. A tempo step tops out at 280 BPM.
- **Copy tune link** lets your bandmates open the same standard. The link leaves out your edits, files and practice notes.
- **Transpose** shows the concert key for each built-in chart and moves the band and changes together. **Written part** shifts only the displayed chords for a B♭, E♭ or F instrument.
- **Exercises** offers timed sets for guitar and piano, bass, drums, melody and voice or a group. In **Metronome**, put the click on 2 and 4 or let it drop out for four bars.
- **Tunes → Change the daily rotation** switches to a custom daily list or the [399-title publisher index](standards.json) for *The Real Book, Volume I, Sixth Edition*. Entries marked **Title only** need your book or your own changes. Search also works by composer or recording artist for the 20 arrangements.

## Play your own fake book

Try the [one-page *Blue Bossa* practice chart](test/fixtures/blue-bossa.pdf). Download the PDF, open it in Room 32 and compare the four lines on the page with the 16 bars the band will play. To give the page a title, choose **Book setup → Custom index** and enter `1 Blue Bossa`.

![The Blue Bossa PDF and its 16-bar chord draft playing side by side at 120 BPM.](screenshots/pdf.webp)

### Set up a book and check the changes

1. Select **Open PDF** or drop a file on the page. A daily tune comes from the bookmarks or the page range. Use **Book setup** to skip covers, change the page step or paste an index, one entry per line like `45 All Blues`. Use the PDF page numbers.
2. **Check the draft** against your chart. The reader looks for chord symbols and bar lines. On an image-only page it runs text recognition locally. Where the reader detects a staff and measure boundaries, a **?** reserves a bar it could not read. Tap the question mark to select it in the editor and type the missing chords. Drums keep time through those gaps. Scans, handwriting, special fonts, repeats, accidentals and split measures often need correction. If the reader misses the chart, type or paste your changes in the editor.
3. **If a page is hard to read**, open **Play a standard alongside this page**. Choose a matching arrangement and press **Use chart**. You can play the trio with the printed score still in view. Check the key and form first. This leaves your saved chart alone until you choose **Save on device**.
4. **Join a second page** if the chart continues. Choose **Join page** under the loop controls, check the added bars below the break and press **Use chords**. The trio keeps time while the score turns. Use the page buttons to check either sheet or repeat the process for another page. Setting pages per tune in **Book setup** controls the daily draw only.
5. **Press Play** for a count-in. Set the tempo, choose swing, bossa nova or ballad, and set 3/4 or 4/4. The band and chord grid transpose together. Your PDF stays as printed.
6. **Practise from memory.** Select the bars you want to loop, turn off the instrument you play and press **Hide chart**. Bring the score back to check where you landed.
7. **Save on device** remembers the chart’s chords, page breaks, style, tempo, meter and starting key. Reopen the same PDF at the first page of the tune to recall it. Other pages keep their separate saved copies. **Forget** removes the saved chart. Practice notes and the JSON log export are separate.

### Writing changes

```text
Dm7 G7 | Cmaj7 | % | Em7 A7b9
Dm7 | G13 | C6/9 | G7/B
```

A vertical bar or newline starts a new measure. Space separates up to four chords in a bar. Use `%` for the preceding bar and `N.C.` for a rest. Enter repeated sections and alternate endings in playing order. In a PDF chart, put `---` on a line by itself at each page turn. Chord symbols drive the rhythm section. The app does not perform melody notation or interpret codas.

Use ← and → to turn pages, **F** to expand the score, **H** to practise from memory and **Esc** to exit the expanded view. Focus the score and press the space bar to play or stop.

### Books and privacy

Open a PDF of up to 300 MB and 10,000 pages in a recent browser. Embedded page images over 24 megapixels can be skipped. For unusually large scans, downsample a copy first. Each chart supports up to 512 bars and 16,000 characters across all its pages.

The app loads the instruments, reader and recognition software from this site. It processes the file in the tab and never uploads the book. Browser storage holds preferences, custom indexes, recent picks, notes, stars, set lists and explicitly saved chord charts. A PDF set list stores page numbers. Clear site data to erase local settings. **Find this recording on YouTube** opens an external search with the tune and recording credit.

## Why yesterday’s tune stays out

The picker removes duplicate titles, shuffles the list reproducibly, then steps through it by local calendar date. Every title gets a turn before the rotation starts again. No two adjacent days match, even at the boundary or when daylight saving time changes.

Shuffle skips yesterday’s daily tune, even on a fresh browser. You can still select it by name. When you edit the list, the browser checks yesterday’s actual pick. That check needs local storage. A custom list needs at least two distinct titles. Different spellings of a tune that are more than punctuation, case or accent changes count as separate titles.

## Command line

Use Node.js 22.18+ or 24+. No packages to install.

```sh
node room-32.ts
node room-32.ts --date 2027-01-15
node room-32.ts --list setlist.txt --yesterday "Blue Bossa"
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

The build produces `index.html` and copies the pinned PDF.js and OCR runtime files to `vendor/` for GitHub Pages. Edit [src](src) and rebuild before committing. For a portable copy, `node build.mjs --standalone` embeds the practice charts, sampled instruments, core reader, worker and fonts in **Room-32.html**. Use the hosted build for scan recognition and full PDF font and image support.

The build hashes the inline module for the page’s Content Security Policy. Rebuild the page after editing the sources.

The hosted page checks for updates when the tab regains focus and every five minutes. **Check for updates** also works on demand. Save any edits before choosing **Reload**.

[MIT license](LICENSE) for the application code. See [credits](SOURCES.md) for libraries, fonts and other assets.
