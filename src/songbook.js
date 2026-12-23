// Compact concert-pitch practice arrangements. Each part expands to real bars.
// The recordings identify a place to listen, not a transcription source.
function arrangement(title, composer, recording, key, bpm, style, form, sections) {
  const starts = [];
  let length = 0;
  const text = [...form]
    .map((letter) => {
      const part = sections[letter];
      const count = part.split('|').length;
      starts.push({ letter, first: length + 1, last: length + count });
      length += count;
      return part;
    })
    .join(' | ');
  return { title, composer, recording, key, bpm, style, starts, form, text };
}
const modal = {
  A: 'Dm7 | % | % | % | % | % | % | %',
  B: 'Ebm7 | % | % | % | % | % | % | %',
};
export const songbook = [
  arrangement(
    'Autumn Leaves',
    'Joseph Kosma',
    'Cannonball Adderley · Somethin’ Else',
    'G minor',
    116,
    'swing',
    'AABC',
    {
      A: 'Cm7 | F7 | Bbmaj7 | Ebmaj7 | Am7b5 | D7b9 | Gm6 | %',
      B: 'Am7b5 | D7b9 | Gm6 | % | Cm7 | F7 | Bbmaj7 | Ebmaj7',
      C: 'Am7b5 | D7b9 | Gm7 C7 | Fm7 Bb7 | Ebmaj7 | D7b9 | Gm6 | %',
    },
  ),
  arrangement(
    'Blue Bossa',
    'Kenny Dorham',
    'Joe Henderson · Page One',
    'C minor',
    124,
    'bossa',
    'AB',
    {
      A: 'Cm7 | % | Fm7 | % | Dm7b5 | G7b9 | Cm7 | %',
      B: 'Ebm7 | Ab7 | Dbmaj7 | % | Dm7b5 | G7b9 | Cm7 | Dm7b5 G7b9',
    },
  ),
  arrangement(
    'So What',
    'Miles Davis',
    'Miles Davis · Kind of Blue',
    'D minor',
    132,
    'swing',
    'AABA',
    modal,
  ),
  arrangement(
    'All Of Me',
    'Gerald Marks & Seymour Simons',
    'Billie Holiday · All of Me',
    'C major',
    126,
    'swing',
    'ABAC',
    {
      A: 'C6 | % | E7 | % | A7 | % | Dm7 | %',
      B: 'E7 | % | Am7 | % | D7 | % | Dm7 | G7',
      C: 'Fmaj7 | Fm6 | C6 E7 | Am7 D7 | Dm7 | G7 | C6 A7 | Dm7 G7',
    },
  ),
  arrangement(
    'Blue Monk',
    'Thelonious Monk',
    'Thelonious Monk Trio · Blue Monk',
    'B♭ blues',
    96,
    'swing',
    'A',
    {
      A: 'Bb7 | Eb7 | Bb7 | % | Eb7 | Edim7 | Bb7 | % | F7 | Eb7 | Bb7 | F7',
    },
  ),
  arrangement(
    'Mr. P.C.',
    'John Coltrane',
    'John Coltrane · Giant Steps',
    'C minor',
    164,
    'swing',
    'A',
    {
      A: 'Cm7 | % | % | % | Fm7 | % | Cm7 | % | Ab7 | G7b9 | Cm7 | G7b9',
    },
  ),
  arrangement(
    'Lady Bird',
    'Tadd Dameron',
    'Tadd Dameron Sextet · Lady Bird',
    'C major',
    138,
    'swing',
    'AB',
    {
      A: 'Cmaj7 | % | Fm7 | Bb7 | Cmaj7 | % | Bbm7 | Eb7',
      B: 'Abmaj7 | % | Am7 | D7 | Dm7 | G7 | Cmaj7 Ebmaj7 | Abmaj7 Dbmaj7',
    },
  ),
  arrangement(
    'Take The “A” Train',
    'Billy Strayhorn',
    'Duke Ellington Orchestra · Take the A Train',
    'C major',
    144,
    'swing',
    'AABA',
    {
      A: 'C6 | % | D7b5 | % | Dm7 | G7 | C6 | Dm7 G7',
      B: 'Fmaj7 | % | % | % | D7 | % | Dm7 | G7',
    },
  ),
  arrangement(
    'There Will Never Be Another You',
    'Harry Warren',
    'Chet Baker · Chet Baker Sings',
    'E♭ major',
    148,
    'swing',
    'ABAC',
    {
      A: 'Ebmaj7 | % | Dm7b5 | G7b9 | Cm7 | % | Bbm7 | Eb7',
      B: 'Abmaj7 | Db7 | Ebmaj7 | Cm7 | F7 | % | Fm7 | Bb7',
      C: 'Abmaj7 | Db7 | Ebmaj7 | Am7b5 D7 | Ebmaj7 Ab7 | Gm7 C7 | Fm7 Bb7 | Eb6',
    },
  ),
  arrangement(
    'Impressions',
    'John Coltrane',
    'John Coltrane · Impressions',
    'D minor',
    176,
    'swing',
    'AABA',
    modal,
  ),
  arrangement(
    'Freddie Freeloader',
    'Miles Davis',
    'Miles Davis · Kind of Blue',
    'B♭ blues',
    114,
    'swing',
    'AB',
    {
      A: 'Bb7 | % | % | % | Eb7 | % | Bb7 | % | F7 | Eb7 | Ab7 | %',
      B: 'Bb7 | % | % | % | Eb7 | % | Bb7 | % | F7 | Eb7 | Bb7 | %',
    },
  ),
  arrangement('Solar', 'Miles Davis', 'Miles Davis · Walkin’', 'C minor', 138, 'swing', 'A', {
    A: 'CmMaj7 | % | Gm7 | C7 | Fmaj7 | % | Fm7 | Bb7 | Ebmaj7 | Ebm7 Ab7 | Dbmaj7 | Dm7b5 G7b9',
  }),
  arrangement(
    'Oleo',
    'Sonny Rollins',
    'Miles Davis · Bags’ Groove',
    'B♭ major',
    172,
    'swing',
    'AABA',
    {
      A: 'Bb6 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 | Fm7 Bb7 | Eb6 Edim7 | Bb6 G7 | Cm7 F7',
      B: 'D7 | % | G7 | % | C7 | % | F7 | %',
    },
  ),
  arrangement(
    'Satin Doll',
    'Duke Ellington & Billy Strayhorn',
    'Duke Ellington · Satin Doll',
    'C major',
    108,
    'swing',
    'AABA',
    {
      A: 'Dm7 G7 | Dm7 G7 | Em7 A7 | Em7 A7 | Am7 D7 | Abm7 Db7 | Cmaj7 | Em7b5 A7',
      B: 'Gm7 C7 | Gm7 C7 | Fmaj7 | % | Am7 D7 | Am7 D7 | G7 | %',
    },
  ),
  arrangement(
    'Blues For Alice',
    'Charlie Parker',
    'Charlie Parker · Blues for Alice',
    'F major',
    144,
    'swing',
    'A',
    {
      A: 'Fmaj7 | Em7b5 A7 | Dm7 G7 | Cm7 F7 | Bb7 | Bbm7 Eb7 | Am7 D7 | Abm7 Db7 | Gm7 | C7 | Fmaj7 D7 | Gm7 C7',
    },
  ),
  arrangement(
    'Giant Steps',
    'John Coltrane',
    'John Coltrane · Giant Steps',
    'B major',
    112,
    'swing',
    'AB',
    {
      A: 'Bmaj7 D7 | Gmaj7 Bb7 | Ebmaj7 | Am7 D7 | Gmaj7 Bb7 | Ebmaj7 F#7 | Bmaj7 | Fm7 Bb7',
      B: 'Ebmaj7 | Am7 D7 | Gmaj7 | C#m7 F#7 | Bmaj7 | Fm7 Bb7 | Ebmaj7 | C#m7 F#7',
    },
  ),
  arrangement(
    'How High The Moon',
    'Morgan Lewis',
    'Ella Fitzgerald · Mack the Knife in Berlin',
    'G major',
    144,
    'swing',
    'ABAC',
    {
      A: 'Gmaj7 | % | Gm7 | C7 | Fmaj7 | % | Fm7 | Bb7',
      B: 'Ebmaj7 | Am7b5 D7 | Gm7 | Am7b5 D7 | Gmaj7 Em7 | Am7 D7 | Bm7 E7 | Am7 D7',
      C: 'Ebmaj7 | Am7b5 D7 | Gmaj7 | Am7 D7 | Bm7 E7 | Am7 D7 | G6 | Am7 D7',
    },
  ),
  arrangement(
    'Straight No Chaser',
    'Thelonious Monk',
    'Thelonious Monk · Straight, No Chaser',
    'F blues',
    126,
    'swing',
    'A',
    {
      A: 'F7 | Bb7 | F7 | Cm7 F7 | Bb7 | Bdim7 | F7 | Am7 D7 | Gm7 | C7 | F7 D7 | Gm7 C7',
    },
  ),
  arrangement(
    'Song For My Father',
    'Horace Silver',
    'Horace Silver · Song for My Father',
    'F minor',
    120,
    'bossa',
    'AAB',
    {
      A: 'Fm7 | % | Eb7 | % | Db7 | C7 | Fm7 | %',
      B: 'Eb7 | % | Fm7 | % | Eb7 | Db7 | C7 | %',
    },
  ),
  arrangement(
    'Misty',
    'Erroll Garner',
    'Erroll Garner · Contrasts',
    'E♭ major',
    72,
    'ballad',
    'AABA',
    {
      A: 'Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 | Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7',
      B: 'Bbm7 | Eb7 | Abmaj7 | % | Am7 D7 | Gmaj7 C7 | Fm7 | Bb7',
    },
  ),
];
