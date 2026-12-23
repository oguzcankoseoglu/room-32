export const practiceModes = {
  combo: 'All instruments',
  melody: 'Melody & voice',
  chords: 'Guitar & piano',
  bass: 'Bass',
  drums: 'Drums',
};

// Keep the three stages together. Each final pass uses material from the first two.
const workouts = {
  combo: [
    [
      ['Find the pocket', 'Tap along with a recording. Find where the first full chorus starts.'],
      ['Copy the phrasing', 'Echo the opening phrase, matching the attacks, accents and rests.'],
      ['Join the band', 'Play along for a chorus. Mute the track for two bars and rejoin in time.'],
    ],
    [
      ['Map the form', 'Count bars in each section. Mark repeats and alternate endings.'],
      ['Cue the landmarks', 'Sing or tap the first phrase of each section. Count through the gaps.'],
      ['Lose the chart', 'Follow the form from memory. Cue each section and land back at the top.'],
    ],
    [
      ['Borrow a rhythm', 'Clap a short rhythm from the melody. Keep the pulse in your feet.'],
      ['Turn it around', 'Repeat that rhythm. Change only the last beat to make an answer.'],
      ['Trade fours', 'Play four bars, then answer for four. Keep trading across the form.'],
    ],
    [
      ['Hear the space', 'Follow the melody and mark the spaces between phrases.'],
      ['Answer the lead', 'Loop one phrase. Fill its last rest without covering the next entrance.'],
      ['Play in the gaps', 'Accompany a recording using only brief replies to the melody.'],
    ],
    [
      ['Set a slow pulse', 'Tap each beat with the click. Clap the opening line over it.'],
      ['Stretch the silence', 'Alternate two bars of playing and two bars of counting silently.'],
      ['Test your time', 'Mute the click for a section. Check your pulse when it returns.'],
    ],
    [
      ['Choose a motif', 'Pick a two-beat idea from the tune and repeat it until it feels easy.'],
      ['Shift the entrance', 'Start the idea one beat later. Keep the next downbeat in place.'],
      ['Build a solo', 'Solo for a chorus using both entrances. Quote the melody at the end.'],
    ],
    [
      ['Choose a peak', 'Sing the melody and mark the phrase you want to bring forward.'],
      ['Shape the approach', 'Start quietly and build towards that phrase. Leave room to get softer.'],
      ['Check the arc', 'Record a full chorus. Listen back and point to the loudest phrase.'],
    ],
    [
      ['Find the pickup', 'Count into the first phrase. Notice where it starts relative to beat one.'],
      ['Loop the seam', 'Connect the last phrase to the first three times without pausing.'],
      ['Call the ending', 'Play the tune twice. Signal the last phrase and give it a clear cutoff.'],
    ],
  ],
  melody: [
    [
      ['Learn by ear', 'Listen to the first phrase on a recording. Sing it back without the track.'],
      ['Catch the details', 'Echo the phrase one breath at a time. Match note lengths and releases.'],
      ['Take the lead', 'Perform the melody with the recording, then try it once from memory.'],
    ],
    [
      ['Find the targets', 'Sing the note that each phrase settles on. Check it against the chord.'],
      ['Approach by step', 'Choose two targets. Approach each from a semitone above, then below.'],
      ['Shape a solo', 'Improvise into those same target notes at the original phrase endings.'],
    ],
    [
      ['Trace the rhythm', 'Speak the melody on one syllable. Tap the beat through every rest.'],
      ['Delay a phrase', 'Enter one beat late. Shorten a held note to meet the next phrase on time.'],
      ['Vary the head', 'Perform the melody twice. Delay selected phrases on the second pass.'],
    ],
    [
      ['Find a key', 'Sing the opening line in a comfortable register and name its first note.'],
      ['Move the line', 'Start a whole step higher. Sing the same intervals and check the pitches.'],
      ['Change keys', 'Alternate the two keys from memory. Include the next phrase in each.'],
    ],
    [
      ['Mark the breaths', 'Choose a breath point for each line. Keep the pulse through the pauses.'],
      ['Shape a long note', 'Swell and fade on a sustained pitch. Keep the pitch steady throughout.'],
      ['Tell the story', 'Record the head with those breaths and swells. Check where each line ends.'],
    ],
    [
      ['Sing the guide tones', 'Pick a chord tone for each change. Sing the line slowly over the roots.'],
      ['Smooth the jumps', 'Replace each large leap with the nearest available chord tone.'],
      ['Connect the notes', 'Solo over the changes. Link your guide tones with short melodic phrases.'],
    ],
    [
      ['Learn the accents', 'Clap the first line. Mark which notes carry the most weight.'],
      ['Change articulation', 'Play or sing it first smoothly, then with short, separated notes.'],
      ['Make a contrast', 'Mix both articulations in a chorus. Keep the original accents clear.'],
    ],
    [
      ['Make a question', 'Take a fragment of the head and stop before its final note.'],
      ['Try three answers', 'Finish the phrase three ways over the same harmony. Sing each ending.'],
      ['Trade with yourself', 'Alternate four bars of melody with four bars of improvised replies.'],
    ],
  ],
  chords: [
    [
      ['Build shells', 'Play roots and thirds. Add the seventh or sixth where the chart calls for it.'],
      ['Connect the shapes', 'Keep common tones and move the other voices by the shortest path.'],
      ['Comp a chorus', 'Play those shells behind a recording. Leave space under the melody.'],
    ],
    [
      ['Find the top note', 'Play the first melody phrase and mark the chord changes underneath.'],
      ['Harmonise the line', 'Keep the melody on top. Add one or two chord tones below each long note.'],
      ['Play chord melody', 'Play the whole phrase in time. Let passing notes stand alone.'],
    ],
    [
      ['Hear the comping', 'Listen to a recording. Clap one bar of the accompaniment rhythm.'],
      ['Place the chords', 'Play that rhythm on one voicing, then carry it through the changes.'],
      ['Follow the soloist', 'Comp with the track. Use the rhythm to answer the soloist’s pauses.'],
    ],
    [
      ['Choose a register', 'Find compact voicings for the first few changes in the middle register.'],
      ['Walk the top voice', 'Connect the highest notes by step or common tone where possible.'],
      ['Bring out the line', 'Comp through the form. Record it and sing back the highest voice.'],
    ],
    [
      ['Learn the roots', 'Play the bass movement alone. Honour any written slash bass notes.'],
      ['Separate the parts', 'Strike each bass note, then answer with a short chord above it.'],
      ['Back the melody', 'Sing the tune over your bass and chord pattern. Drop any crowded hits.'],
    ],
    [
      ['Outline the harmony', 'Use two notes per chord to bring out each change in chord quality.'],
      ['Add one colour', 'Try an extension on one chord. Check it against the melody by ear.'],
      ['Compare two takes', 'Comp once with plain voicings and once with the new colour. Listen back.'],
    ],
    [
      ['Set the groove', 'Place one short chord on each downbeat. Let the click carry the rests.'],
      ['Anticipate a change', 'Move one chord an eighth note early. Hold it across the beat.'],
      ['Vary the placement', 'Mix early and on-beat entries for a chorus. Keep the tempo steady.'],
    ],
    [
      ['Pick a turnaround', 'Loop the last few bars into the top. Play only the written bass notes.'],
      ['Voice the return', 'Add compact chords and find the smallest move into the opening voicing.'],
      ['Lead the repeat', 'Comp two choruses. Use that voicing change to cue the return to the head.'],
    ],
  ],
  bass: [
    [
      ['Map the bass notes', 'Play roots at each change, using written bass notes on slash chords.'],
      ['Aim for the next root', 'Approach the next bass note by a semitone wherever there is room.'],
      ['Walk the form', 'Play one note per beat. Land on the bass targets at each change.'],
    ],
    [
      ['Study the feel', 'Tap along to a recording. Listen for the length of each bass note.'],
      ['Match the releases', 'Play along on roots. End each note with the recorded bass player.'],
      ['Carry the groove', 'Continue the pattern with the track muted. Rejoin at the next section.'],
    ],
    [
      ['Trace the intervals', 'Sing the bass movement, then find it on your instrument in one register.'],
      ['Reverse direction', 'Move a large leap by an octave to make a smaller interval.'],
      ['Choose a contour', 'Build a line that climbs towards a high point and falls back to the top.'],
    ],
    [
      ['Find the fifths', 'Play each root and the fifth specified by its chord quality.'],
      ['Add the thirds', 'Connect root and fifth with the third where it fits the harmony.'],
      ['Walk with variety', 'Mix both patterns in time. Change direction at each new phrase.'],
    ],
    [
      ['Hear the head', 'Sing the first phrase while tapping the beat. Mark the longest notes.'],
      ['Answer in the bass', 'Play a short bass fill under one held note. Return to the next root.'],
      ['Support the tune', 'Play along with the head. Place fills only where the melody leaves room.'],
    ],
    [
      ['Check the pulse', 'Play the downbeats with a click. Count the remaining beats aloud.'],
      ['Play through rests', 'Leave every other bar silent. Come back on the correct chord.'],
      ['Hold the form', 'Walk a chorus from memory. Rest for the last bar and nail the return.'],
    ],
    [
      ['Locate the shift', 'Find a tricky change and play the two bass notes slowly in time.'],
      ['Try both approaches', 'Lead into the target first from a half step below, then from above.'],
      ['Join the sections', 'Play into and out of the change in context. Record both approaches.'],
    ],
    [
      ['Grab a motif', 'Play a short melody fragment in your bass register. Sing it as you play.'],
      ['Turn it into a line', 'Keep its rhythm and change the pitches to fit the next few chords.'],
      ['Take a bass solo', 'Solo with that rhythm for one chorus. Return to the groove at the top.'],
    ],
  ],
  drums: [
    [
      ['Find the ride feel', 'Play along with a recording. Match the cymbal pulse and subdivisions.'],
      ['Add a second voice', 'Hold that cymbal pattern and echo the melody accents on the snare.'],
      ['Support a solo', 'Keep the ride steady. Answer the soloist with short snare phrases.'],
    ],
    [
      ['Count the form', 'Sing the head over a steady foot pulse. Count the bars in each section.'],
      ['Set up the changes', 'Play a short fill before each new section. Land on its first beat.'],
      ['Cue the band', 'Play the form from memory. Set up each section without adding beats.'],
    ],
    [
      ['Learn the head', 'Tap the melody rhythm on one surface. Count through the rests.'],
      ['Orchestrate the tune', 'Move the accents to a second surface. Keep quieter notes on the first.'],
      ['Solo on the melody', 'Take a chorus around the kit. Let the head’s rhythm guide each phrase.'],
    ],
    [
      ['Hear four bars', 'Loop four bars of groove. Count each downbeat aloud from one to four.'],
      ['Make a four-bar solo', 'Repeat a short idea for three bars. Use the fourth to set up the groove.'],
      ['Trade fours', 'Alternate four bars of groove and four of solo. Sing the form throughout.'],
    ],
    [
      ['Find a soft sound', 'Play the groove quietly. Match the volume of consecutive cymbal strokes.'],
      ['Shape the accents', 'Play melody accents above the groove without raising its base volume.'],
      ['Control the room', 'Build through a chorus and drop to a whisper as the melody returns.'],
    ],
    [
      ['Anchor the time', 'Play a steady groove with the click. Sing the opening phrase.'],
      ['Leave a hole', 'Rest for one bar out of four. Keep singing and rejoin on the next beat.'],
      ['Test the return', 'Leave a whole phrase silent. Land with the recording on the next one.'],
    ],
    [
      ['Isolate a hit', 'Pick an accent in the melody and clap it against a steady pulse.'],
      ['Set up the hit', 'Play a short pickup into the accent. Keep the foot pulse unchanged.'],
      ['Catch the ensemble', 'Play the full head with a recording. Set up that hit and release together.'],
    ],
    [
      ['Borrow a phrase', 'Copy a short solo rhythm from a recording and tap it back on the snare.'],
      ['Move the sticking', 'Play it with each hand leading. Keep accents on the same notes.'],
      ['Answer on the kit', 'Use the rhythm as a call and reply on the toms. Return to time cleanly.'],
    ],
  ],
};

// Eight sets rotate independently of the 399-tune book. A new take advances
// only the workout and never changes the pick or touches the practice log.
export function planFor(mode, day, take = 0) {
  const sets = Object.hasOwn(workouts, mode) ? workouts[mode] : workouts.combo;
  const offset = Number.isSafeInteger(take) ? take : 0;
  const index = ((day % sets.length) + (offset % sets.length) + 2 * sets.length) % sets.length;
  return sets[index].map(([title, instruction]) => [title, instruction]);
}
