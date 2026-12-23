# Tune catalog

The 399 titles come from the **Song List** on Hal Leonard’s page for
[*The Real Book, Volume I, Sixth Edition*, C Edition](https://www.halleonard.com/product/240221/the-real-book-volume-i-sixth-edition)
(HL 240221, ISBN 9780634060380).

The product description advertises 400 songs, but the print and digital lists
on the page each name the same 399 titles. The catalog uses those entries.
The publisher does not list a page number for each tune, so use your copy’s
index to find a chart.

Each entry represents one tune. Alternate titles stay together, as in
“Chega De Saudade (No More Blues)”. The titles are unique after ignoring
case, accents, spaces and punctuation. “Yesterday” and “Yesterdays” are
different compositions.

The index contains title metadata only. Hal Leonard has no affiliation with this project.

The [practice repertoire](REPERTOIRE.md) is a subset of the index. The app supplies its own compact harmonic arrangements for practising these compositions and a listening suggestion for each one. The references point to recordings a player can look up. They do not imply that the accompaniment reproduces those recordings. The repo contains no recorded tracks, printed pages from the book or melody transcriptions.

## On-device reading

- [PDF.js](https://github.com/mozilla/pdf.js) via pdfjs-dist, distributed under [Apache 2.0](vendor/pdfjs/LICENSE). Font, CMap, WebAssembly and ICC notices accompany their files.
- [Tesseract.js](https://github.com/naptha/tesseract.js) and its [WebAssembly core](https://github.com/naptha/tesseract.js-core), [Apache 2.0](vendor/ocr/LICENSE.md). The English recognition data is from [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast) via @tesseract.js-data/eng, [Apache 2.0](https://github.com/tesseract-ocr/tessdata_fast/blob/main/LICENSE).

## Acoustic trio

The [sound bank](assets/trio.mp3) contains individual notes and percussion hits from two [CC0](assets/trio-CC0.txt) collections by Versilian Studios. The player schedules them from the chord chart in Web Audio.

- [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e) supplied the Steinway B grand piano, suspended cymbal, snare, sticks and bass drum. Piano notes come from the close microphones, without the sustain pedal, at velocity layer 2.
- [VS Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e/Strings/Solo%20Contrabass/Pizz) supplied two plucked takes for each sampled bass pitch. Recorded by Sam Gossner and Simon Dalzell, with sample cutting by Elan Hickler.

The excerpts were trimmed, filtered, levelled, downmixed to mono and encoded at 44.1 kHz. A few bass pitches received small tuning corrections. Each [region](assets/trio.json) gives the MIDI root, start time and playable duration in seconds. The short gaps keep adjacent notes separate. The band chooses the nearest sample, changes its playback rate and alternates available takes. The recordings contain no song performances.

## Typography

The handwritten chord symbols use [MuseJazz Text](https://github.com/musescore/MuseScore/blob/v4.6.1/fonts/musejazz/MuseJazzText.otf) by Torsten Hämmerle and Abraham Lee, under the [SIL Open Font License 1.1](assets/musejazz-OFL.txt).

The other typefaces are bundled locally via [Fontsource](https://fontsource.org/), each under the SIL Open Font License 1.1.

- [Anton](assets/anton-OFL.txt) for titles and tempo
- [Archivo](assets/archivo-OFL.txt) for controls and exercise text
- [IBM Plex Mono](assets/plex-OFL.txt) for timing and credits

## Player controls

The playlist, search, favourite, mixer, loop and navigation symbols come from [Phosphor Icons 2.1.1](https://github.com/phosphor-icons/core) under the [MIT license](assets/phosphor-MIT.txt). The selected paths are bundled in [symbols.svg](assets/symbols.svg).
