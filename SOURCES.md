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

## Typography

The handwritten chord symbols use [MuseJazz Text](https://github.com/musescore/MuseScore/blob/v4.6.1/fonts/musejazz/MuseJazzText.otf) by Torsten Hämmerle and Abraham Lee, under the [SIL Open Font License 1.1](assets/musejazz-OFL.txt).

The other typefaces are bundled locally via [Fontsource](https://fontsource.org/), each under the SIL Open Font License 1.1.

- [Anton](assets/anton-OFL.txt) for titles and tempo
- [Archivo](assets/archivo-OFL.txt) for controls and exercise text
- [IBM Plex Mono](assets/plex-OFL.txt) for timing and credits
