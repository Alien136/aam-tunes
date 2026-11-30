"""Saxophone Book 2: the curriculum (first draft, 28 Nov 2026).

The book after the Beginner Booklet. Same page system and the same generator (tools/build_beginner.py --book2);
this file holds only the content. Written notes, the same for alto and tenor.

Book 1 ends with: low C to high C, F sharp, B flat, C sharp; whole notes to eighth notes and the dotted quarter;
4/4 and 3/4; the keys of C, G, F and D; mp, mf, crescendo, accent, fermata, slur, tie.
Book 2 adds, unit by unit: the full dynamic ladder; E flat and the key of B flat, eighth rests, staccato and tenuto;
G sharp, the key of A, A minor, syncopation; low C sharp, B and B flat, cut time, the key of E flat; 6/8, E minor and
D minor, tempo words; high C sharp, D and E flat, triplets; high E and F, sixteenth notes, G minor; the dotted eighth
and sixteenth, the key of E, grace notes and trills; the chromatic scale over the whole instrument; showpieces.

Sources: every tune that is not our own writing was read from ABC notation at the Traditional Tune Archive
(tunearch.org) or folktunefinder.com on 28 Nov 2026 and its source is in the line's `src`. Everything marked Etude,
Exercise or Showpiece is our own writing.
"""
import re

MARKS = {"@accel": '^\\markup \\italic "accel."', "@rit": '^\\markup \\italic "rit."', "@atempo": '^\\markup \\italic "a tempo"',
         "@fine": '^\\markup \\bold "Fine"', "@dc": '^\\markup \\bold "D.C. al Fine"', "@subp": '\\p^\\markup \\italic "subito"'}
def _m(s):
    for k, v in MARKS.items(): s = s.replace(k, v)
    return s

TTA = "read from the ABC notation at the Traditional Tune Archive (tunearch.org), 28 Nov 2026"
FTF = "read from the ABC notation at folktunefinder.com, 28 Nov 2026"
MUT = "taken from the score at the Mutopia Project (public domain), by score_excerpt.py on 29 Nov 2026: "
OURS = "Exercise"


def units(L, CLAP, WRITE, EAR, DUET):
    T = lambda *a, **k: L(a[0], _m(a[1]), *a[2:], **k)
    create = lambda sub: dict(type="create", title="Your turn", sub=sub)
    check = lambda *items: dict(type="check", items=list(items))
    U = []

    # ------------------------------------------------------------------ 1
    U.append(dict(title="Warm-up: loud and soft", notes=[],
      boxes=[("symbol", "The dynamic ladder", "From softest to loudest: <b>pp</b> (pianissimo, very soft), <b>p</b> (piano, soft), <b>mp</b>, <b>mf</b>, <b>f</b> (forte, loud), <b>ff</b> (fortissimo, very loud). Loud is more air, not more bite."),
             ("skill", "Soft playing", "Soft notes need the same fast, steady air through a smaller opening. If the note dies or drops, you slowed the air."),
             ("word", "Étude", "French for <b>study</b>: a piece written to train one skill. Each unit in this book ends with one. Learn it slowly first."),
             ("word", "Tempo ladder", "Three metronome speeds for one piece: slow, medium, and performance. Climb one step only when the step below is clean three times.")],
      lines=[T("Long tones: the swell", "g'1\\pp\\< ~ | g'1\\ff\\> ~ | g'1\\pp | r1 | c''1\\pp\\< ~ | c''1\\ff\\> ~ | c''1\\pp | r1", "Eight slow beats louder, eight softer. Keep the pitch still.", bpl=8, tempo=60),
             T("The dynamic ladder", "c''4\\pp c'' c'' c'' | c''\\p c'' c'' c'' | c''\\mp c'' c'' c'' | c''\\mf c'' c'' c'' | c''\\f c'' c'' c'' | c''1\\ff", "Six clear steps. Tongue every note the same way.", bpl=6),
             T("C major, two octaves", "c'8\\mf\\< d' e' f' g' a' b' c'' | d'' e'' f'' g'' a'' b'' c'''4\\f | c'''8\\> b'' a'' g'' f'' e'' d'' c'' | b' a' g' f' e' d' c'4\\p", "Louder going up, softer coming down.", pill="SCALE", bpl=4, tempo=72),
             T("G major", "g'8 a' b' c'' d'' e'' fis'' g'' | fis'' e'' d'' c'' b' a' g'4 | g'8 b' d'' g'' d'' b' g'4", key="g", pill="SCALE", bpl=3, tempo=72),
             T("F major", "f'8 g' a' bes' c'' d'' e'' f'' | e'' d'' c'' bes' a' g' f'4 | f'8 a' c'' f'' c'' a' f'4", key="f", pill="SCALE", bpl=3, tempo=72),
             T("D major", "d'8 e' fis' g' a' b' cis'' d'' | cis'' b' a' g' fis' e' d'4 | d'8 fis' a' d'' a' fis' d'4", key="d", pill="SCALE", bpl=3, tempo=72),
             T("Étude 1: Morning Run", "c''8\\mf d'' e'' c'' d'' e'' f'' d'' | e'' f'' g'' e'' f''4 d'' | e''8 d'' c'' b' a' b' c'' a' | b'4 g' g'2 | c''8\\< d'' e'' c'' d'' e'' f'' d'' | e'' f'' g'' e'' a''4 g''\\f | f''8\\> e'' d'' c'' b' c'' d'' b' | c''2.\\mp r4 | "
               "a'8\\p b' c'' a' b' c'' d'' b' | c'' d'' e'' c'' d''4 b' | c''8 b' a' g' f' g' a' f' | g'4 e' e'2 | a'8\\< b' c'' d'' e'' f'' g'' a'' | g''\\f f'' e'' d'' c'' d'' e'' c'' | d''\\> c'' b' a' g' a' b' g' | c''1\\p",
               "Tempo ladder: ♩ = 72, 96, 120. Every dynamic is part of the piece.", src=None, bpl=4, tempo=72, tempo_word="Allegro"),
             T("Duet: Two Voices", "f'4\\mf a' c''2 | d''4 c'' a'2 | bes'4 a' g' f' | g'2. r4 | f'4\\p a' c''2 | d''4 f'' e'' d'' | c''\\< a' bes' g' | f'1\\f",
               DUET, key="f", b="f'2 e'2 | f'4 e' f'2 | d'4 f' e' d' | e'2. r4 | a'2 g'2 | bes'4 a' g' f' | e' f' d' e' | f'1"),
             check("I can play six different dynamics on one note.", "My soft notes start cleanly and stay in tune.", "I can play Étude 1 at ♩ = 96 with every dynamic.")]))

    # ------------------------------------------------------------------ 2
    U.append(dict(title="E flat and the key of B flat",
      notes=[("ees'", "Low E♭", "Low D fingering plus the E♭ key under your right pinky."), ("ees''", "E♭", "The same fingering with the octave key.")],
      boxes=[("key", "The key of B♭", "Two flats in the key signature: every B is <b>B♭</b> and every E is <b>E♭</b>."),
             ("rhythm", "Eighth rest", "Half a beat of silence. Count the rest out loud at first: \"(1) and 2 and\"."),
             ("symbol", "Staccato and tenuto", "A dot over or under a note is <b>staccato</b>: short and light. A line is <b>tenuto</b>: full length, leaning on the note."),
             ("skill", "Two B♭ fingerings", "<b>Bis</b>: your left index finger presses B and the small key below it together. Use it in flat keys. <b>Side</b>: A plus the side key. Use it when B♭ sits next to B natural.")],
      lines=[CLAP("c'4 r8 c' c'4 r8 c' | r8 c' c'4 r8 c' c'4 | c'8 c' r c' c' r c'4 | r8 c' r c' c'2", None),
             T("Long tones: E flat", "ees'1 | r1 | ees''1 | r1 | bes'1 | r1", "Right pinky stays curved on its key.", names=True, hl=["ees'", "ees''"], tempo=60),
             T("D to E flat", "d'4 ees' d' ees' | f'2 ees'2 | d''4 ees'' d'' ees'' | f''2 ees''2", "Only the pinky moves.", key="bb"),
             T("Bis B flat", "bes'4 a' bes' a' | bes' c'' bes' c'' | bes'8 a' bes' c'' bes' a' bes' c'' | bes'1", "Use the bis key all the way through.", key="bb"),
             T("Side B flat", "a'4 bes' b' c'' | b' bes' a'2", "B♭ next to B natural: use the side key."),
             T("B flat major", "bes'8 c'' d'' ees'' f'' g'' a'' bes'' | a'' g'' f'' ees'' d'' c'' bes'4 | bes'8 d'' f'' bes'' f'' d'' bes'4", key="bb", pill="SCALE", bpl=3, tempo=72),
             T("Short and long", "bes'8-. bes'-. c''-. c''-. d''4-- d''-- | ees''8-. ees''-. d''-. d''-. c''4-- bes'-- | f''8-. f''-. ees''-. ees''-. d''4-- c''-- | bes'8-. d''-. f''-. d''-. bes'2--", "Staccato eighths, tenuto quarters.", key="bb"),
             T("Off the beat", "r8 bes' d'' f'' r8 f'' d'' bes' | r8 c'' ees'' g'' r8 g'' ees'' c'' | r8 d'' f'' bes'' r8 a'' g'' f'' | ees''8 d'' c'' a' bes'2", "Breathe before you start, not in the rests.", key="bb"),
             T("Étude 2: Light Feet", "bes'8-.\\mf d''-. f''-. d''-. bes'4 r | c''8-. ees''-. g''-. ees''-. c''4 r | d''8( ees'' f'' g'') a''-. g''-. f''-. ees''-. | d''4-- c''-- bes'2 | "
               "bes'8-.\\p d''-. f''-. d''-. bes'4 r | c''8-. ees''-. g''-. ees''-. c''4 r | f''8(\\< g'' a'' bes'') a''-. f''-. ees''-. c''-. | bes'4--\\f bes''-- bes'2 | "
               "g'8(\\mf bes' d'' g'') fis''4-- g''-- | ees''8( d'' c'' bes') a'4-- d''-- | g'8( bes' d'' g'') fis''-. g''-. a''-. fis''-. | g''2 r2 | "
               "f''8-.\\f d''-. bes'-. d''-. f''4 r | ees''8-. c''-. a'-. c''-. ees''4 r | d''8(\\> c'' bes' a') bes'-. g'-. f'-. a'-. | bes'2.\\p r4",
               "Tempo ladder: ♩ = 80, 104, 126. Slurs smooth, dots short.", key="bb", bpl=4, tempo=80, tempo_word="Allegretto"),
             check("Low E♭ and E♭ speak at once, without a bump from D.", "I know when to use bis B♭ and when to use side B♭.", "I can play Étude 2 at ♩ = 104 with every dot and line.")]))

    # ------------------------------------------------------------------ 3
    U.append(dict(title="G sharp and the key of A",
      notes=[("gis'", "G♯", "G fingering plus the G♯ key: the top key under your left pinky."), ("gis''", "Upper G♯", "The same fingering with the octave key.")],
      boxes=[("key", "The key of A", "Three sharps: <b>F♯</b>, <b>C♯</b> and <b>G♯</b>."),
             ("key", "A minor", "A minor uses the key signature of C major: no sharps or flats. In the <b>harmonic minor</b> scale the seventh note is raised a half step: G becomes G♯."),
             ("rhythm", "Syncopation", "An accent that falls <b>between</b> the beats. The pattern eighth, quarter, eighth puts the long note on the \"and\". Count \"1 AND (2) and\"."),
             ("word", "Enharmonic", "Two names for one sound. <b>G♯</b> and <b>A♭</b> are the same key on the saxophone. So are D♯ and E♭, and A♯ and B♭."),
             ("word", "Accelerando and ritardando", "<b>accel.</b>: gradually faster. <b>rit.</b>: gradually slower. <b>a tempo</b>: back to the speed you had before.")],
      lines=[CLAP("c'8 c'4 c'8 c'4 c' | c'8 c'4 c'8 c'8 c'4 c'8 | c'4 c'8 c'4 c'8 c'4 | c'8 c'4 c'8 c'2", None),
             T("Long tones: G sharp", "gis'1 | r1 | gis''1 | r1", "Pinky down before you blow.", names=True, hl=["gis'", "gis''"], tempo=60),
             T("G, G sharp, A", "g'4 gis' a' gis' | g' gis' a'2 | g''4 gis'' a'' gis'' | g'' gis'' a''2", "Slide the pinky on and off. Nothing else moves."),
             T("A major", "a'8 b' cis'' d'' e'' fis'' gis'' a'' | gis'' fis'' e'' d'' cis'' b' a'4 | a'8 cis'' e'' a'' e'' cis'' a'4", key="a", pill="SCALE", bpl=3, tempo=72),
             T("A minor: natural, then harmonic", "a'8 b' c'' d'' e'' f'' g'' a'' | g'' f'' e'' d'' c'' b' a'4 | a'8 b' c'' d'' e'' f'' gis'' a'' | gis'' f'' e'' d'' c'' b' a'4 | a'8 c'' e'' a'' e'' c'' a'4", key="am", pill="SCALE", bpl=5, tempo=72),
             T("Syncopation Street", "a'8\\mf cis''4 e''8 a''4 gis'' | fis''8 a''4 fis''8 e''2 | d''8 fis''4 d''8 cis''4 e'' | b'8 cis''4 d''8 e''2 | a'8 cis''4 e''8 a''4 gis'' | fis''8 a''4 fis''8 e''4 cis'' | d''8 b'4 gis'8 a'4 cis'' | a'1",
               "Lean on every long note that starts on an \"and\".", key="a", bpl=4, tempo=84),
             T("Étude 3: Minor Chase", "a'8\\mf b' c'' d'' e''4 e'' | f''8 e'' d'' c'' b'4 e' | a'8 b' c'' d'' e'' f'' gis'' a'' | gis''4 e'' e''2 | a''8\\f gis'' a'' e'' f'' e'' d'' c'' | b' c'' d'' b' gis'4 e' | a'8 c'' b' d'' c'' e'' d'' b' | a'2. r4 | "
               "e''8\\p@accel d'' c'' b' a' b' c'' a' | b'\\< c'' d'' b' c'' d'' e'' c'' | d'' e'' f'' d'' e'' f'' gis'' e'' | a''4\\f a''-> a''2-> | f''8@rit e'' d'' c'' b'4 gis' | a'8 c'' e'' c'' a'4 e' | f'4\\> e' d' gis' | a'1\\p\\fermata",
               "Tempo ladder: ♩ = 84, 108, 132. The accelerando starts in bar 9.", key="am", bpl=4, tempo=84, tempo_word="Allegro"),
             create("Write four bars in A minor that use G♯ and one syncopated rhythm."),
             check("G♯ sounds the moment I tongue it, in both octaves.", "I can clap and play a syncopated rhythm without rushing.", "I can explain what enharmonic means and name two pairs.")]))

    # ------------------------------------------------------------------ 4
    U.append(dict(title="The bottom of the horn",
      notes=[("cis'", "Low C♯", "Low C plus the C♯ key: left pinky."), ("b", "Low B", "Low C plus the B key: left pinky."), ("bes", "Low B♭", "Low C plus the B♭ key at the bottom of the pinky table. The lowest note you have.")],
      boxes=[("skill", "Low notes", "Slow, warm air, as if fogging a window. Drop your jaw a little and keep your pinkies firm. Never bite: biting makes low notes jump up an octave."),
             ("rhythm", "Cut time", "The time signature ¢ (or 2/2) has <b>two</b> beats in a bar, and the <b>half note</b> gets the beat. It looks like 4/4 and feels twice as fast."),
             ("key", "The key of E♭", "Three flats: <b>B♭</b>, <b>E♭</b> and <b>A♭</b>. A♭ is the G♯ fingering."),
             ("symbol", "D.C. al Fine", "<b>Da capo al fine</b>: go back to the beginning and play until the word <b>Fine</b> (the end)."),
             ("symbol", "First and second endings", "Play the bar under bracket 1, repeat, then skip bracket 1 and play bracket 2 instead.")],
      lines=[T("Long tones: down to low B flat", "c'1 | r1 | b1 | r1 | bes1 | r1 | cis'1 | r1", "If a note gurgles, relax your jaw and slow the air.", names=True, hl=["cis'", "b", "bes"], bpl=8, tempo=60),
             T("Rolling pinky", "c'2 b2 | c'2 bes2 | b2 bes2 | c'1 | c'4 b c' bes | b bes b c' | cis' c' b bes | bes1", "Roll the left pinky across the rollers. Do not lift it.", bpl=8),
             T("B flat major, two octaves", "bes8 c' d' ees' f' g' a' bes' | c'' d'' ees'' f'' g'' a'' bes''4 | bes''8 a'' g'' f'' ees'' d'' c'' bes' | a' g' f' ees' d' c' bes4", key="bb", pill="SCALE", bpl=4, tempo=66),
             T("E flat major", "ees'8 f' g' aes' bes' c'' d'' ees'' | d'' c'' bes' aes' g' f' ees'4 | ees'8 g' bes' ees'' bes' g' ees'4", key="eb", pill="SCALE", bpl=3, tempo=72),
             CLAP("c'2 c'2 | c'4 c' c'2 | c'4 c'8 c' c'4 c' | c'1", None, time="2/2"),
             T("In two", "ees'4 g' bes' ees'' | d''2 bes'2 | c''4 aes' f' d' | ees'1", "Tap two beats in every bar, not four.", key="eb", time="2/2"),
             T("March of the Low Notes", "\\repeat volta 2 { ees'4\\f ees' bes2 | ees'4 g' bes'2 | aes'4 f' d' bes | } \\alternative { { ees'4 g' bes'2 | } { ees'2 ees'2 } }", "First ending, repeat, then the second ending.", key="eb", time="2/2", bpl=5),
             T("Étude 4: Deep Water", "c'4\\mf e' g' c'' | b'8 a' g' f' e'4 c' | b4 d' g' b' | a'8 g' f' e' d'4 b | c'4 e' g' c'' | e''8 d'' c'' b' a' g' f' e' | d'4 b bes b | c'2. r4@fine | "
               "bes4\\p d' f' bes' | a'8 g' f' ees' d'4 bes | cis'4 e' g' bes' | a'2 g'2@dc",
               "Tempo ladder: ♩ = 72, 92, 112. After bar 12 go back to the start and stop at Fine.", bpl=4, tempo=72, tempo_word="Moderato"),
             T("Étude 4b: Quick March", "ees'4\\f g' bes' ees'' | d''8 ees'' f'' d'' bes'2 | c''4 aes' f' c'' | bes'8 aes' g' f' ees'2 | g'4 bes' ees'' g'' | f''8 ees'' d'' c'' bes'4 d'' | ees''8 d'' c'' bes' aes' g' f' d' | ees'4 bes ees'2",
               "In two. Tempo ladder: half note = 60, 80, 100.", key="eb", time="2/2", bpl=4, tempo=120),
             check("Low C♯, B and B♭ speak softly, without a honk.", "I can feel cut time in two.", "I can follow a first and second ending and a D.C. al Fine without stopping.")]))

    # ------------------------------------------------------------------ 5
    U.append(dict(title="Six-eight time", notes=[],
      boxes=[("rhythm", "Six-eight time", "Six eighth notes in a bar, grouped <b>three and three</b>. You feel two big beats, and each big beat is a dotted quarter note. Count \"<b>1</b>-2-3 <b>4</b>-5-6\"."),
             ("key", "E minor and D minor", "<b>E minor</b> uses the key signature of G major (one sharp); its harmonic scale raises D to D♯, the E♭ fingering. <b>D minor</b> uses the key signature of F major (one flat); its harmonic scale raises C to C♯."),
             ("word", "Tempo words", "<b>Andante</b>: walking pace. <b>Moderato</b>: medium. <b>Allegretto</b>: fairly quick. <b>Allegro</b>: fast. <b>Vivace</b>: lively. <b>Presto</b>: very fast."),
             ("skill", "Tonguing in threes", "Keep the air moving and let the tongue only flick the reed: \"tu-du-du\". For speed, slur the first two notes and tongue the third.")],
      lines=[CLAP("c'4. c'4. | c'8 c' c' c'4. | c'4 c'8 c'4 c'8 | c'8 c' c' c' c' c' | c'4. c'4 c'8 | c'2.", None, time="6/8", bpl=6),
             T("Two big beats", "g'4. b'4. | d''8 c'' b' a'4. | b'4 c''8 d''4 e''8 | d''4. g'4.", "Tap your foot twice in each bar.", key="g", time="6/8"),
             T("Threes", "g'8 a' b' c'' d'' e'' | d'' c'' b' a' b' c'' | b' c'' d'' e'' fis'' g'' | fis'' e'' d'' g''4.", "A small accent on the first note of each group.", key="g", time="6/8"),
             T("E minor: natural, then harmonic", "e'8 fis' g' a' b' c'' d'' e'' | d'' c'' b' a' g' fis' e'4 | e'8 fis' g' a' b' c'' dis'' e'' | dis'' c'' b' a' g' fis' e'4 | e'8 g' b' e'' b' g' e'4", key="em", pill="SCALE", bpl=5, tempo=72),
             T("D minor: natural, then harmonic", "d'8 e' f' g' a' bes' c'' d'' | c'' bes' a' g' f' e' d'4 | d'8 e' f' g' a' bes' cis'' d'' | cis'' bes' a' g' f' e' d'4 | d'8 f' a' d'' a' f' d'4", key="dm", pill="SCALE", bpl=5, tempo=72),
             T("Sicilienne", "d''4(\\p e''8) f''4( e''8) | d''4( cis''8) d''4. | f''4( g''8) a''4( g''8) | f''4( e''8) d''4. | bes''4(\\mf a''8) g''4( f''8) | e''4( d''8) cis''4. | d''4(\\> e''8 f'' e'' cis'') | d''2.\\p",
               "Slow and smooth: the long-short swing of 6/8.", key="dm", time="6/8", bpl=4, tempo=54, tempo_word="Andante"),
             T("Étude 5: Tarantella", "e''8\\mf b' e'' g''4 fis''8 | e''8 dis'' e'' b'4. | a'8 b' c'' b'4 a'8 | g'8 fis' g' e'4. | e''8 b' e'' g''4 fis''8 | e'' fis'' g'' a''4. | g''8 fis'' e'' dis''4 b'8 | e''4. e''4 r8 | "
               "g''8\\f fis'' g'' b''4 a''8 | g'' fis'' e'' d''4. | c''8 b' c'' e''4 d''8 | c'' b' a' b'4. | e''8\\p b' e'' g''4 fis''8 | e'' dis'' e'' b'4. | c''8\\< b' a' g' fis' dis' | e'4.\\f e'4 r8",
               "Tempo ladder: dotted quarter = 60, 84, 108.", key="em", time="6/8", bpl=4, tempo=60, tempo_word="Vivace"),
             T("The Irish Washerwoman", "d''8 | b'8 g' g' d' g' g' | b' g' b' d'' c'' b' | c'' a' a' e' a' a' | c'' a' c'' e'' d'' c'' | b' g' g' d' g' g' | b' g' b' d'' c'' b' | c'' b' c'' a' d'' c'' | b' g' g' g'4 d''8 | "
               "g''8 fis'' g'' g' b' d'' | g'' fis'' g'' b'' a'' g'' | fis'' d'' d'' a' d'' d'' | fis'' d'' fis'' a'' g'' fis'' | e'' g'' g'' d'' g'' g'' | c'' g'' g'' b' g'' g'' | c'' b' c'' a' d'' c'' | b' g' g' g'4",
               "Irish jig. Tempo ladder: dotted quarter = 66, 92, 116.", key="g", time="6/8", partial="8", bpl=4, tempo=66, tempo_word="Allegro",
               src=FTF + " (\"Irish Washerwoman, The\", tune 50983, in G as there; the pick-up of two sixteenth notes written as one eighth note)"),
             create("Write four bars in 6/8 in E minor. End on E."),
             check("I can feel 6/8 in two big beats.", "I can play E minor and D minor harmonic from memory.", "I can play The Irish Washerwoman at dotted quarter = 92.")]))

    # ------------------------------------------------------------------ 6
    U.append(dict(title="The palm keys",
      notes=[("cis'''", "High C♯", "The octave key and nothing else."), ("d'''", "High D", "Octave key plus the first palm key, pressed with the side of your left index finger."), ("ees'''", "High E♭", "High D plus the second palm key.")],
      boxes=[("skill", "Palm keys", "Keep your left hand curved over the pearls and rock it onto the palm keys: do not reach with straight fingers. Fast, cold air. Loosen your jaw instead of pinching."),
             ("rhythm", "Triplet", "Three notes in the time of two. An <b>eighth-note triplet</b> fills one beat: say \"tri-po-let\". A small 3 marks it."),
             ("symbol", "sfz, fp and marcato", "<b>sfz</b> (sforzando): a sudden strong accent. <b>fp</b>: loud, then at once soft. A wedge (^) over a note is <b>marcato</b>: marked, heavier than an accent.")],
      lines=[CLAP("c'4 \\tuplet 3/2 { c'8 c' c' } c'4 \\tuplet 3/2 { c'8 c' c' } | \\tuplet 3/2 { c'8 c' c' } \\tuplet 3/2 { c'8 c' c' } c'2 | c'8 c' \\tuplet 3/2 { c'8 c' c' } c'8 c' \\tuplet 3/2 { c'8 c' c' } | c'1", None),
             T("Long tones: the palm keys", "c'''1 | r1 | cis'''1 | r1 | d'''1 | r1 | ees'''1 | r1", "Listen for a full sound, not a thin one.", names=True, hl=["cis'''", "d'''", "ees'''"], bpl=8, tempo=60),
             T("Into the palm keys", "b''4 c''' cis''' d''' | cis''' c''' b''2 | c'''4 d''' c''' d''' | ees'''2 d'''2", "Rock the hand. Keep the fingers close."),
             T("Twos and threes", "d''8 e'' \\tuplet 3/2 { fis''8 g'' a'' } b''8 a'' \\tuplet 3/2 { g''8 fis'' e'' } | d''8 fis'' \\tuplet 3/2 { a''8 fis'' d'' } a'2 | \\tuplet 3/2 { d''8 e'' fis'' } \\tuplet 3/2 { g''8 a'' b'' } \\tuplet 3/2 { cis'''8 d''' cis''' } \\tuplet 3/2 { b''8 a'' g'' } | fis''4 e'' d''2",
               "Even eighths, then even triplets. The beat does not change.", key="d", bpl=2),
             T("D major, two octaves", "d'8 e' fis' g' a' b' cis'' d'' | e'' fis'' g'' a'' b'' cis''' d'''4 | d'''8 cis''' b'' a'' g'' fis'' e'' d'' | cis'' b' a' g' fis' e' d'4 | d'8 fis' a' d'' fis'' a'' d'''4 | a''8 fis'' d'' a' fis'4 d'", key="d", pill="SCALE", bpl=3, tempo=66),
             T("E flat major, the upper octave", "ees''8 f'' g'' aes'' bes'' c''' d''' ees''' | d''' c''' bes'' aes'' g'' f'' ees''4", key="eb", pill="SCALE", bpl=2, tempo=66),
             T("Étude 6: Fanfare", "d''4-^\\f fis''-^ a''2 | \\tuplet 3/2 { a''8 b'' cis''' } d'''4-^ a''2 | b''4\\fp a'' g''8 fis'' e'' d'' | e''2\\sfz r2 | d''4-^\\f fis''-^ a''2 | \\tuplet 3/2 { b''8 cis''' d''' } cis'''4-^ b''2 | a''8\\< b'' cis''' d''' cis''' b'' a'' g'' | fis''4\\ff e''-^ d''2-^",
               "Tempo ladder: ♩ = 76, 96, 116. Big sound, relaxed jaw.", key="d", bpl=4, tempo=76, tempo_word="Allegro"),
             T("Harvest Home", "a'8 fis' | d'8 a' fis' a' d' a' fis' a' | d'' e'' fis'' e'' d'' cis'' b' a' | e'' a' fis'' a' g'' a' fis'' a' | \\tuplet 3/2 { e''8 fis'' e'' } \\tuplet 3/2 { d''8 cis'' b' } \\tuplet 3/2 { a'8 b' a' } \\tuplet 3/2 { g'8 fis' e' } | "
               "d'8 a' fis' a' d' a' fis' a' | d'' e'' fis'' e'' d'' cis'' b' a' | e'' a' fis'' a' g'' e'' cis'' e'' | d''4 d''8 cis'' d''4 cis''8 d'' | "
               "e''8 a' \\tuplet 3/2 { a'8 a' a' } fis''8 a' \\tuplet 3/2 { a'8 a' a' } | g''8 a' fis'' a' e'' a' \\tuplet 3/2 { a'8 a' a' } | e''8 a' fis'' a' g'' a' fis'' a' | \\tuplet 3/2 { e''8 fis'' e'' } \\tuplet 3/2 { d''8 cis'' b' } \\tuplet 3/2 { a'8 b' a' } \\tuplet 3/2 { g'8 fis' e' } | "
               "d'8 a' fis' a' d' a' fis' a' | d'' e'' fis'' e'' d'' cis'' b' a' | e'' a' fis'' a' g'' e'' cis'' e'' | d''4 d''8 cis'' d''4",
               "Hornpipe from Scotland, Ireland and England. Tempo ladder: ♩ = 72, 96, 120.", key="d", partial="4", bpl=4, tempo=72, tempo_word="Allegro",
               src=FTF + " (\"Harvest Home\", tune 163461, in D as there)"),
             create("Write four bars in D that use one triplet and one palm-key note."),
             check("High C♯, D and E♭ come out full, not pinched.", "I can switch between eighth notes and triplets without changing the beat.", "I can play Harvest Home at ♩ = 96.")]))

    # ------------------------------------------------------------------ 7
    U.append(dict(title="High E and F, and sixteenths",
      notes=[("e'''", "High E", "High E♭ fingering plus the top side key, pressed with the side of your right index finger."), ("f'''", "High F", "All three palm keys plus the top side key. The highest note in this book.")],
      boxes=[("rhythm", "Sixteenth notes", "Four to a beat. Count \"1-e-and-a 2-e-and-a\". An eighth and two sixteenths is \"1 . and-a\"; two sixteenths and an eighth is \"1-e-and\"."),
             ("key", "G minor", "G minor uses the key signature of B♭ major (two flats). Its harmonic scale raises F to F♯."),
             ("word", "Subito, molto, poco a poco", "<b>subito</b>: suddenly. <b>molto</b>: very. <b>poco a poco</b>: little by little."),
             ("skill", "Fast fingers", "Keep every finger touching or just above its key. Practice a fast bar in groups of four notes, slowly, then join two groups, then four. Speed comes from small, relaxed movements.")],
      lines=[CLAP("c'4 c'16 c' c' c' c'4 c'16 c' c' c' | c'8 c'16 c' c'8 c'16 c' c'4 c' | c'16 c' c'8 c'16 c' c'8 c'16 c' c' c' c'4 | c'1", None),
             T("Long tones: the top", "d'''1 | r1 | e'''1 | r1 | f'''1 | r1", "Open throat, fast air.", names=True, hl=["e'''", "f'''"], tempo=60),
             T("Four to a beat", "c''16 d'' e'' f'' g''4 g''16 f'' e'' d'' c''4 | d''16 e'' f'' g'' a''4 a''16 g'' f'' e'' d''4 | e''16 f'' g'' a'' b''4 b''16 a'' g'' f'' e''4 | c''16 d'' e'' f'' g'' a'' b'' c''' c'''2",
               "Start at ♩ = 60. All four sixteenths the same length.", bpl=2, tempo=60),
             T("Gallop", "bes'8 c''16 d'' ees''8 f''16 g'' f''8 ees''16 d'' c''4 | c''8 d''16 ees'' f''8 g''16 a'' g''8 f''16 ees'' d''4 | d''8 ees''16 f'' g''8 a''16 bes'' a''8 g''16 f'' ees''8 d''16 c'' | bes'8 d''16 f'' bes''8 f''16 d'' bes'2",
               "Long, short-short.", key="bb", bpl=2, tempo=66),
             T("G minor: natural, then harmonic", "g'8 a' bes' c'' d'' ees'' f'' g'' | f'' ees'' d'' c'' bes' a' g'4 | g'8 a' bes' c'' d'' ees'' fis'' g'' | fis'' ees'' d'' c'' bes' a' g'4 | g'8 bes' d'' g'' d'' bes' g'4", key="gm", pill="SCALE", bpl=5, tempo=72),
             T("Étude 7: Whirlwind", "g''16\\f fis'' g'' a'' bes''8 g'' d''16 c'' d'' ees'' f''8 d'' | ees''16 d'' ees'' f'' g''8 ees'' d''16 c'' bes' a' g'4 | g'16@subp a' bes' c'' d'' c'' bes' a' bes' c'' d'' ees'' f'' ees'' d'' c'' | d''16\\< ees'' fis'' g'' a'' g'' fis'' ees'' d''4 r4 | "
               "g''16\\f fis'' g'' a'' bes''8 g'' d''16 c'' d'' ees'' f''8 d'' | ees''16 f'' g'' a'' bes'' a'' g'' f'' ees'' d'' c'' bes' a'8 fis' | g'16 bes' d'' g'' bes'' g'' d'' bes' a' c'' fis'' a'' c'''8 a'' | g''4-^ g'-^ r2",
               "Tempo ladder: ♩ = 54, 72, 92. Bar 3 is suddenly soft.", key="gm", bpl=2, tempo=54, tempo_word="Allegro molto"),
             T("The Rakes of Mallow", "g'8 b' g' b' | g' b' c''16 b' a' g' | fis'8 a' fis' a' | fis' a' d''16 c'' b' a' | g'8 b' g' b' | g' b' d''4 | c''16 b' a' g' fis' g' a' c'' | b'8 g' g'4 | "
               "g''8 fis''16 e'' d''8 c'' | b' c'' d''4 | g''8 fis''16 e'' d''8 c'' | b' g'' a'4 | g''8 fis''16 e'' d''8 c'' | b' g' c''4 | c''16 b' a' g' fis' g' a' c'' | b'8 g' g'4",
               "Irish, 1733. Tempo ladder: ♩ = 60, 84, 108.", key="g", time="2/4", bpl=4, tempo=60, tempo_word="Allegro",
               src=TTA + " (\"The Rakes of Mallow\", from Walsh, Caledonian Country Dances, 1733; in G as there; written in 2/4 with the note lengths halved)"),
             check("High E and F speak without cracking.", "I can count and play sixteenth notes evenly at ♩ = 72.", "I can play Étude 7 at ♩ = 72 with the subito piano.")]))

    # ------------------------------------------------------------------ 8
    U.append(dict(title="Dotted eighths and trills", notes=[],
      boxes=[("rhythm", "Dotted eighth and sixteenth", "One beat split <b>long-short</b>: three sixteenths, then one. Count \"1 . . a 2 . . a\". Keep the short note late and light, right before the next beat."),
             ("key", "The key of E", "Four sharps: <b>F♯</b>, <b>C♯</b>, <b>G♯</b> and <b>D♯</b>. D♯ is the E♭ fingering."),
             ("symbol", "Grace note", "A tiny note with a slash, played as fast as you can just before the main note. It takes no time of its own."),
             ("symbol", "Trill", "<b>tr</b> over a note: switch quickly between that note and the next note above in the key, for the whole length of the note.")],
      lines=[CLAP("c'8. c'16 c'8. c'16 c'4 c' | c'8. c'16 c'8 c' c'8. c'16 c'4 | c'4 c'8. c'16 c'8. c'16 c'8. c'16 | c'1", None),
             T("Long-short", "d''8. e''16 fis''8. g''16 a''4 a'' | b''8. a''16 g''8. fis''16 e''2 | fis''8. g''16 a''8. b''16 a''8. g''16 fis''8. e''16 | d''1", "Not a triplet: the short note is very late.", key="d", bpl=4),
             T("E major", "e'8 fis' gis' a' b' cis'' dis'' e'' | dis'' cis'' b' a' gis' fis' e'4 | e'8 gis' b' e'' b' gis' e'4", key="e", pill="SCALE", bpl=3, tempo=72),
             T("Grace notes and trills", "\\acciaccatura a'8 g'4 \\acciaccatura c''8 b'4 \\acciaccatura e''8 d''2 | b'2\\trill a'2\\trill | \\acciaccatura a'8 g'8 b' \\acciaccatura e''8 d''8 g'' fis''2\\trill | g''1", "Grace notes before the beat. Trills even and relaxed.", key="g", bpl=4),
             T("Étude 8: Hornpipe", "e''8.\\mf gis''16 b''8. gis''16 e''8. dis''16 e''4 | fis''8. a''16 cis'''8. a''16 fis''8. e''16 fis''4 | gis''8. b''16 a''8. gis''16 fis''8. e''16 dis''8. cis''16 | b'4 b''4 b'2 | "
               "e''8.\\f gis''16 b''8. gis''16 e''8. dis''16 e''4 | a''8. gis''16 fis''8. e''16 dis''8. e''16 fis''4 | gis''8.\\> fis''16 e''8. dis''16 cis''8. b'16 a'8. gis'16 | e'2.\\p r4",
               "Tempo ladder: ♩ = 66, 84, 104.", key="e", bpl=2, tempo=66, tempo_word="Allegretto"),
             T("The British Grenadiers", "a'8 | d''8 a' d'' e'' | fis'' g''16 fis'' e''8 fis''16 g'' | a''8 d'' fis''16 e'' d'' cis'' | d''16 d' e' fis' g' a' b' cis'' | d''8 a' d'' e'' | fis'' g''16 fis'' e''8 fis''16 g'' | a'8 d'' fis''16 e'' d'' cis'' | d''4. fis''8 | "
               "a''8. b''16 a''8 g'' | fis''8. g''16 a''8 a'' | b'' b'' a''16 g'' fis'' e'' | e''4( cis''8) a' | d'' cis''16 d'' e''8 d''16 e'' | fis''8 e''16 fis'' g''8 fis''16 g'' | a''8 d'' fis''16 e'' d'' cis'' | d''4.",
               "English march. Tempo ladder: ♩ = 60, 80, 100.", key="d", time="2/4", partial="8", bpl=4, tempo=60, tempo_word="Moderato",
               src=TTA + " (\"British Grenadiers [1]\", from Kerr's Merry Melodies vol. 3, no. 380; in D as there)"),
             T("The Girl I Left Behind Me", "g''16 fis'' | e''8 c'' b' a' | b' g' e' fis' | g'8. a'16 g' a' b' c'' | d''8. b'16 g''8 fis''16 g'' | e''8 c'' b' a' | b' e' e'16 fis' g' a' | b' a' g' fis' e'8 fis' | g'4 g'8 e'' | "
               "e''8 fis'' g'' fis''16 e'' | fis''8 b' b' d'' | e'' fis'' g''16 fis'' e'' d'' | e''8. fis''16 g''8 fis''16 g'' | e''8 c'' b' a' | b' e' e'16 fis' g' a' | b' a' g' fis' e'8 fis' | g'4 g'8",
               "Also called Brighton Camp. Tempo ladder: ♩ = 60, 80, 100.", key="g", time="2/4", partial="8", bpl=4, tempo=60, tempo_word="Allegro",
               src=TTA + " (\"The Girl I Left Behind Me [1]\", from Hime's Pocket Book for the German Flute or Violin, c. 1810; in G as there; first two strains; one dotted sixteenth pair written even)"),
             check("My dotted eighths sound long-short, not like triplets.", "I can play a grace note without making the bar longer.", "I can play one of the two marches at ♩ = 80.")]))

    # ------------------------------------------------------------------ 9
    U.append(dict(title="The chromatic scale", notes=[],
      boxes=[("word", "Chromatic scale", "A scale that moves by <b>half steps</b> through every note. It is usually written with sharps going up and flats coming down."),
             ("skill", "Chromatic fingerings", "Three fingerings make the chromatic scale smooth: <b>side B♭</b> between A and B; <b>side C</b> (B plus the middle side key) between B and C♯; and the <b>chromatic F♯</b> key (F plus the small key by your right ring finger) between F and G."),
             ("word", "Enharmonic pairs", "C♯ = D♭,  D♯ = E♭,  F♯ = G♭,  G♯ = A♭,  A♯ = B♭. The fingering is the same; only the name changes."),
             ("word", "Cadenza", "A free passage for the soloist, played out of strict time. Hold the notes with a fermata and take your time between phrases.")],
      lines=[T("Half steps from the bottom", "bes4 b c' cis' | d' ees' e' f' | fis' g' gis' a' | bes'1", "Say each note name before you play it."),
             T("Chromatic scale, one octave", "c'8 cis' d' dis' e' f' fis' g' | gis' a' ais' b' c''2 | c''8 b' bes' a' aes' g' ges' f' | e' ees' d' des' c'2", "Sharps up, flats down.", pill="SCALE", bpl=4, tempo=66),
             T("The whole saxophone", "bes8 b c' cis' d' dis' e' f' | fis' g' gis' a' ais' b' c'' cis'' | d'' dis'' e'' f'' fis'' g'' gis'' a'' | ais'' b'' c''' cis''' d''' dis''' e''' f''' | "
               "f'''8 e''' ees''' d''' des''' c''' b'' bes'' | a'' aes'' g'' ges'' f'' e'' ees'' d'' | des'' c'' b' bes' a' aes' g' ges' | f' e' ees' d' des' c' b bes",
               "Low B♭ to high F and back: all 32 notes. Tempo ladder: ♩ = 60, 80, 100.", pill="SCALE", bpl=4, tempo=60),
             T("Chromatic in sixteenths", "c''16 cis'' d'' dis'' e'' f'' fis'' g'' gis'' a'' ais'' b'' c'''4 | c'''16 b'' bes'' a'' aes'' g'' ges'' f'' e'' ees'' d'' des'' c''4", "One octave in three beats.", bpl=1, tempo=60),
             T("Étude 9: Hornet", "a'16\\p gis' a' bes' a' gis' a' b' c'' b' c'' cis'' d'' cis'' d'' dis'' | e''\\< dis'' e'' f'' e'' dis'' e'' fis'' g'' fis'' g'' gis'' a''4\\f | a''16 gis'' g'' fis'' f'' e'' ees'' d'' des'' c'' b' bes' a'8 r8 | e'16\\p f' fis' g' gis' a' bes' b' c'' cis'' d'' dis'' e''4 | "
               "e''16 dis'' e'' f'' e'' dis'' e'' fis'' g'' fis'' g'' gis'' a'' gis'' a'' bes'' | b''\\< bes'' b'' c''' b'' bes'' b'' c''' cis''' c''' cis''' d''' dis'''8 e'''\\ff | e'''16\\> ees''' d''' des''' c''' b'' bes'' a'' aes'' g'' ges'' f'' e'' ees'' d'' des'' | c''16 b' bes' a' gis'4 a'2\\p",
               "Tempo ladder: ♩ = 50, 66, 84. Fingers stay on the keys.", key="am", bpl=1, tempo=50, tempo_word="Presto"),
             T("Cadenza", "e''2\\fermata\\f e''16 f'' g'' a'' b'' c''' d''' e''' | f'''2\\fermata f'''16 e''' d''' c''' b'' a'' g'' f'' | e''16\\> d'' c'' b' a' g' f' e' d' c' b bes b4@rit | c'1\\fermata\\p", "Free time. Hold each fermata, then run.", bpl=2),
             create("Write your own four-bar cadenza. Use a fermata and one chromatic run."),
             check("I can play the chromatic scale from low B♭ to high F and back in one go.", "I use side B♭, side C and the chromatic F♯ where they help.", "I can name the enharmonic partner of any sharp or flat.")]))

    # ------------------------------------------------------------------ 10
    U.append(dict(title="Showpieces", notes=[],
      boxes=[("skill", "How to learn a hard piece", "1. Play it at half speed with a metronome. 2. Mark the three hardest bars and loop each one ten times. 3. Join bars in pairs. 4. Climb the tempo ladder one step a day. 5. Play it for someone."),
             ("word", "Performance", "Before you play, hear the first bar in your head at the tempo you want. If you slip, keep going: the beat never waits.")],
      lines=[T("F major, two octaves", "f'8 g' a' bes' c'' d'' e'' f'' | g'' a'' bes'' c''' d''' e''' f'''4 | f'''8 e''' d''' c''' bes'' a'' g'' f'' | e'' d'' c'' bes' a' g' f'4", "Warm up with this before Showpiece 3.", key="f", pill="SCALE", bpl=4, tempo=66),
             T("Showpiece 1: Tarantella", "a'8\\f d'' f'' a''4 g''8 | f'' e'' d'' cis''4 a'8 | bes' d'' g'' bes''4 a''8 | g'' f'' e'' a''4. | a'8 d'' f'' a''4 g''8 | f'' g'' a'' bes''4 d'''8 | cis''' bes'' a'' g'' f'' e'' | d''4. d''4 r8 | "
               "f''8\\p a'' c''' c'''4 bes''8 | a'' g'' f'' e''4 c''8 | d'' f'' bes'' bes''4 a''8 | g'' f'' e'' f''4. | a'8\\< d'' f'' a'' d''' f''' | e'''\\ff d''' cis''' d'''4 a''8 | bes''8 g'' e'' cis''-> a'-> g'-> | f'8 e' cis' d'4.\\fermata",
               "Tempo ladder: dotted quarter = 72, 100, 126.", key="dm", time="6/8", bpl=4, tempo=72, tempo_word="Presto"),
             T("Showpiece 2: Devil's Dream", "e''8 gis'' | a''8 gis'' a'' e'' a'' gis'' a'' e'' | a'' gis'' a'' e'' fis'' e'' d'' cis'' | d'' fis'' b' fis'' d'' fis'' b' fis'' | d'' fis'' b' fis'' gis'' fis'' e'' gis'' | "
               "a''8 gis'' a'' e'' a'' gis'' a'' e'' | a'' gis'' a'' e'' fis'' e'' d'' cis'' | b' cis'' d'' e'' gis'' fis'' e'' d'' | cis'' a' b' cis'' a'4 e''8 d'' | "
               "cis''8 e'' a' e'' cis'' e'' a' e'' | cis'' e'' a' e'' fis'' e'' d'' cis'' | d'' fis'' b' fis'' d'' fis'' b' fis'' | d'' fis'' b' fis'' gis'' fis'' e'' d'' | "
               "cis''8 e'' a' e'' cis'' e'' a' e'' | cis'' e'' a' e'' fis'' e'' d'' cis'' | b' cis'' d'' e'' gis'' fis'' e'' d'' | cis'' a' b' cis'' a'4",
               "American and Scottish reel, in cut time. Tempo ladder: half note = 60, 84, 108.", key="a", time="2/2", partial="4", bpl=4, tempo=120, tempo_word="Presto",
               src=TTA + " (\"Devil's Dream [1]\"; in A as there; the last note of each strain written as a quarter note)"),
             T("Showpiece 3: Perpetual Motion", "f''16\\mf e'' f'' g'' a'' g'' a'' bes'' c''' bes'' a'' g'' f'' e'' d'' c'' | d''16 c'' d'' e'' f'' e'' f'' g'' a'' g'' f'' e'' d'' c'' bes' a' | bes'16 a' bes' c'' d'' c'' d'' e'' f'' e'' d'' c'' bes' a' g' f' | e'16 f' g' a' bes' c'' d'' e'' f''4 r4 | "
               "a''16\\f gis'' a'' bes'' a'' g'' f'' e'' d'' cis'' d'' e'' d'' c'' bes' a' | g''16 fis'' g'' a'' g'' f'' e'' d'' c'' b' c'' d'' c'' bes' a' g' | f'16\\< a' c'' f'' a'' c''' a'' f'' e'' g'' bes'' c''' e'''8 c''' | f'''4-^\\ff r4 c''16\\p bes' a' g' f' e' d' c' | "
               "bes16\\< c' d' e' f' g' a' bes' c'' d'' e'' f'' g'' a'' bes'' c''' | d'''16\\f c''' bes'' a'' g'' f'' e'' d'' c'' bes' a' g' f' e' d' c' | f'16 a' c'' f'' e'' g'' bes'' e''' f'''8-^ c'''-^ a''-^ f''-^ | f'4-^ r4 f''2\\fermata",
               "Low B♭ to high F. Tempo ladder: ♩ = 54, 72, 92.", key="f", bpl=1, tempo=54, tempo_word="Allegro"),
             check("I can play one showpiece at its middle tempo without stopping.", "I have performed one piece from this book for another person.", "I can play every note from low B♭ to high F.")]))
    def add(k, *lines):                                              # tunes go in before the unit's "Your turn" and Checkpoint
        ls = U[k - 1]["lines"]; at = next(i for i, x in enumerate(ls) if x["type"] in ("create", "check"))
        ls[at:at] = list(lines)
    def tune(title, name, sub, src, shift=(0, 0), **kw):
        key, unit, text = TUNES[name]
        return L(title, abc(text, key, unit, shift), sub, src=src, **kw)
    add(1, tune("Marching Through Georgia", "georgia", "Henry Clay Work, 1865. Tempo ladder: ♩ = 84, 104, 120.", TTA + " (\"Marching Through Georgia\", in D as there)", key="d", partial="4", bpl=6, tempo=84, tempo_word="Allegro"))
    add(2, tune("The Ash Grove", "ash", "Welsh air. Smooth and singing. Tempo ladder: ♩ = 96, 120, 144.", TTA + " (\"The Ash Grove\"; moved from G to B♭; trills left out and one dotted pair written even)", shift=(2, 3), key="bb", time="3/4", bpl=8, tempo=96, tempo_word="Moderato"))
    add(3, tune("Speed the Plough", "plough", "English and Scottish reel, 1799. Tempo ladder: ♩ = 84, 108, 132.", TTA + " (\"Speed the Plough [1]\", in A as there; the dotted pairs written as even eighth notes)", key="a", bpl=4, tempo=84, tempo_word="Allegro"))
    add(4, tune("Staten Island Hornpipe", "staten", "In two. Down to low B♭. Tempo ladder: half note = 60, 80, 100.", TTA + " (\"Staten Island Hornpipe\"; moved from D to B♭)", shift=(-2, -4), key="bb", time="2/2", partial="4", bpl=4, tempo=120),
           tune("Liberty", "liberty", "American reel, in two. Tempo ladder: half note = 60, 84, 104.", TTA + " (\"Liberty [1]\"; moved from D to E♭)", shift=(1, 1), key="eb", time="2/2", bpl=4, tempo=120),
           tune("Soldier's Joy", "soldier", "From a 1770 English manuscript. Tempo ladder: half note = 60, 84, 108.", TTA + " (\"Soldier's Joy [1]\", William Clarke manuscript, Lincoln, 1770; in D as there)", key="d", time="2/2", partial="4", bpl=4, tempo=120))
    add(5, tune("Off She Goes", "offshe", "English and Irish jig. Tempo ladder: dotted quarter = 60, 84, 108.", TTA + " (\"Off She Goes [1]\", in D as there; the ornaments left out and the two-note runs in the second strain written as one eighth note)", key="d", time="6/8", bpl=4, tempo=60, tempo_word="Allegro"),
           tune("Haste to the Wedding", "haste", "From a 1770 English manuscript. Tempo ladder: dotted quarter = 66, 92, 116.", TTA + " (\"Come Haste to the Wedding [1]\", William Clark manuscript, Lincoln, 1770; in D as there)", key="d", time="6/8", partial="8", bpl=4, tempo=66, tempo_word="Vivace"))
    add(5, tune("Morrison's Jig", "morrison", "Irish jig in E dorian: E minor with C sharp. Tempo ladder: dotted quarter = 60, 84, 108.", TTA + " (\"Morrison's Jig [1]\", in E dorian as there; the rolls left out; each strain played once)", key="em", time="6/8", bpl=4, tempo=60, tempo_word="Allegro"))
    add(6, tune("Fisher's Hornpipe", "fisher", "In two, with one triplet. Tempo ladder: half note = 60, 80, 100.", TTA + " (\"Fisher's Hornpipe\", in F as there)", key="f", time="2/2", partial="4", bpl=4, tempo=120, tempo_word="Allegro"))
    add(6, tune("The Minstrel Boy", "minstrel", "Irish air (The Moreen). Up to high D. Tempo ladder: ♩ = 72, 88, 104.", TTA + " (\"The Minstrel Boy\"; moved from G to D)", shift=(4, 7), key="d", partial="8", bpl=4, tempo=72, tempo_word="Moderato"))
    add(7, tune("Arkansas Traveler", "arkansas", "American, 1840s. Tempo ladder: ♩ = 60, 80, 100.", TTA + " (\"Arkansas Traveler [1]\"; moved from D to F; bar 10 ends on an eighth note as bar 14 does, where the page text had a note too long for the bar)", shift=(2, 3), key="f", time="2/4", bpl=4, tempo=60, tempo_word="Allegro"),
           tune("The Sailor's Hornpipe", "sailor", "Low B♭ to high B♭. Tempo ladder: ♩ = 54, 72, 92.", TTA + " (\"Sailor's Hornpipe [1]\", in B♭ as there; the top note of each double stop; in bar 11 the page text had a C flat, written here as C)", key="bb", time="2/4", partial="8", bpl=4, tempo=54, tempo_word="Allegro"))
    add(9, tune("Rickett's Hornpipe", "rickett", "English, 1780s. Tempo ladder: ♩ = 54, 72, 92.", TTA + " (\"Rickett's Hornpipe\", the setting titled \"Danced by Aldridge\"; in B♭ as there)", key="bb", time="2/4", partial="8.", bpl=4, tempo=54, tempo_word="Allegro"))
    add(8, tune("Garryowen", "garry", "Irish quickstep. Every rhythm from Units 5, 7 and 8. Tempo ladder: dotted quarter = 66, 88, 112.", TTA + " (\"Garryowen\", in G as there)", key="g", time="6/8", partial="8", bpl=4, tempo=66, tempo_word="Vivace"))
    # ---- classical melodies (29 Nov 2026): each taken from a public-domain score by tools/score_excerpt.py, never from memory
    add(4, T("Lullaby (Wiegenlied)", "d''8\\p d'' | f''4. d''8 d''4 | f''2 d''8 f'' | bes''4 a''4. g''8 | g''4 f''4 c''8 d'' | ees''4 c''4 c''8 d'' | ees''4 r4 c''8 ees'' | a''8 g'' f''4 a''4 | bes''4 r4 bes'8 bes' | "
             "bes''2 g''8 ees'' | f''2 d''8 bes' | ees''4 f''4 g''4 | d''8 f''4. bes'8 bes' | bes''2\\< g''8 ees'' | f''2\\> d''8 bes' | ees''8 f'' d''4 c''4 | bes'2\\pp",
             "Johannes Brahms, 1868. Sing it through the horn. Tempo ladder: ♩ = 76, 92, 108.", key="bb", time="3/4", partial="4", bpl=4, tempo=76, tempo_word="Andante",
             src=MUT + "BrahmsJ/LullabyBrahms-C (the voice part), moved from C to B♭; the sixteenth-note turn in the next-to-last bar written as two eighth notes"))
    add(3, T("In the Hall of the Mountain King", "a'8\\pp b' c'' d'' | e'' c'' e''4 ees''8 b' ees''4 | d''8 bes' d''4 a'8 b' c'' d'' | e'' c'' e'' a'' g'' e'' c'' e'' | g''2 e''8@accel fis'' gis'' a'' | "
             "b''8\\< gis'' b''4 c'''8 gis'' c'''4 | b''8 gis'' b''4 e''8 fis'' gis'' a'' | b''8 gis'' b''4 c'''8 gis'' c'''4 | b''2\\f",
             "Edvard Grieg, Peer Gynt, 1875. Start very soft and slow, then faster and louder. Tempo ladder: ♩ = 80, 104, 132.", key="am", partial="2", bpl=4, tempo=80, tempo_word="Alla marcia",
             src=MUT + "GriegE/O46/Dans_l_antre_du_roi_de_la_montagne (the right hand, bars 2-6 and 10-14), moved from B minor to A minor and up two octaves"))
    add(7, T("Old French Song", "d'8\\p | g' a' bes' c'' | d''4. d''8 | c'' d'' ees'' c'' | d''4. d''8 | c'' d'' ees'' c'' | d''8 ees''16 d'' c''8 bes' | a'4. ~ a'16 g' | g'4. d'8 | g' a' bes' c'' | d''4. d''8 | c'' d'' ees'' c'' | d''4. d''8 | c'' d'' ees'' c'' | d''8 ees''16 d'' c''8 bes' | a'4. ~ a'16 g' | g'2 | "
             "g'4\\mf g'8 a' | bes'4. bes'8 | c''4 c''4 | a'4. a'8 | d''4.\\< d''8 | ees''8 f''16 ees'' d''8 c'' | bes'4\\> a'8 g' | a'4. d'8\\p | g' a' bes' c'' | d''4. d''8 | c'' d'' ees'' c'' | d''4. d''8 | c'' d'' ees'' c'' | d''8 ees''16 d'' c''8 bes' | a'4. ~ a'16 g' | g'2",
             "Pyotr Tchaikovsky, Album for the Young, 1878. Tempo ladder: ♩ = 60, 72, 84.", key="gm", time="2/4", partial="8", bpl=8, tempo=60, tempo_word="Moderato assai",
             src=MUT + "TchaikovskyPI/O39/16OldFrenchSong (the melody), in G minor as there; the last bar of the inner voice left out"),
           T("Waltz in A flat, Op. 39 No. 15", "g'4\\p ~ | g'8 ees' ees' g' g'4 ~ | g'8 ees' ees' g' aes' bes'16 aes' | g'4 f' g' ~ | g'8 ees' ees' bes' c''4 ~ | c''8 g' g' bes' c''4 ~ | c''8 g' g' bes' d'' c'' | bes'4 a' bes' ~ | "
             "bes'8 d' d' g' g'4 ~ | g'8 ees' ees' g' g'4 ~ | g'8 ees' ees' g' aes' bes'16 aes' | g'4 f' g' ~ | g'8 ees' ees' bes' c''4 ~ | c''8 g' g' bes' c''4 ~ | c''8 g' g' bes' d'' c'' | bes'4 a' bes' ~ | bes'8 g' g' bes' bes'4",
             "Johannes Brahms, 1865: the first strain. Lean into each tied note. Tempo ladder: ♩ = 88, 108, 126.", key="eb", time="3/4", partial="4", bpl=4, tempo=88, tempo_word="Moderato",
             src=MUT + "BrahmsJ/O39/waltz-op39-15 (the top of the right hand), moved from A♭ to E♭"))
    add(8, T("Largo, New World Symphony", "g'8.\\pp bes'16 bes'4 g'8. f'16 ees'4 | f'8. g'16 bes'8. g'16 f'2 | g'8. bes'16 bes'4 g'8. f'16 ees'4 | f'8 g' f'8. ees'16 ees'2 | c''8.\\p ees''16 ees''4 d''8 bes' c''4 | c''8 ees'' d'' bes' c''2 | "
             "c''8. ees''16 ees''4 d''8 bes' c''4 | c''8 ees'' d'' bes' c''2 | g'8.\\pp bes'16 bes'4 g'8 f' ees'4 | f'8. g'16 bes'8. g'16 f'2 | g'8. bes'16 bes'4 ees''8.\\< f''16 g''4 | f''8.\\> ees''16 f''8 c'' ees''2\\pp",
             "Antonín Dvořák, Symphony No. 9, 1893: the English horn solo. Tempo ladder: ♩ = 50, 60, 72.", key="eb", bpl=4, tempo=50, tempo_word="Largo",
             src=MUT + "DvorakA/O95/Sym9 (oboe II and English horn part, second movement, bars 7-18), moved from D♭ to E♭"),
           T("Theme from Sonata K. 331", "cis''8.\\p d''16 cis''8 e''4 e''8 | b'8. cis''16 b'8 d''4 d''8 | a'4 a'8 b'4 b'8 | cis''4 e''16 d'' cis''4 b'8 | cis''8. d''16 cis''8 e''4 e''8 | b'8. cis''16 b'8 d''4 d''8 | a'4 b'8 cis''4 d''8 | cis''4 b'8 a'4 r8",
             "Wolfgang Amadeus Mozart, 1783. Graceful, in two. Tempo ladder: dotted quarter = 44, 52, 60.", key="a", time="6/8", bpl=4, tempo=44, tempo_word="Andante grazioso",
             src=MUT + "MozartWA/KV331/KV331_1_1_tema (the top of the right hand, bars 1-8), in A as there;"),
           T("March of the Wooden Soldiers", "d''8\\mf r8 d''8 r8 | b'8. ais'16 b'8 r16 cis''16 | d''8 r8 d''8 r8 | b'8. ais'16 b'8 r16 cis''16 | d''8 r8 e''8 r8 | fis''8 r8 fis''8 r8 | g''8 r16 fis''16 e''8 r16 d''16 | e''8 r4. | "
             "d''8 r8 d''8 r8 | b'8. ais'16 b'8 r16 cis''16 | d''8 r8 d''8 r8 | b'8. ais'16 b'8 r16 cis''16 | d''8\\< r8 e''8 r8 | fis''8 r8 fis''8 r8 | e''8\\f r16 d''16 cis''8 r16 b'16 | a'8 r4.",
             "Pyotr Tchaikovsky, Album for the Young, 1878. Crisp and light. Tempo ladder: ♩ = 72, 88, 104.", key="d", time="2/4", bpl=4, tempo=72, tempo_word="Tempo di marcia",
             src=MUT + "TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers (the top of the right hand, bars 1-16), in D as there"))
    add(9, T("Rondo alla Turca", "b'16\\p a' gis' a' | c''8 r8 d''16 c'' b' c'' | e''8 r8 f''16 e'' dis'' e'' | b''16 a'' gis'' a'' b'' a'' gis'' a'' | c'''4 a''8 c''' | b''8 a'' g'' a'' | b''8 a'' g'' a'' | b''8 a'' g'' fis'' | e''4 e''8 f'' | "
             "g''8 g'' a''16 g'' f'' e'' | d''4 e''8 f'' | g''8 g'' a''16 g'' f'' e'' | d''4 c''8 d'' | e''8 e'' f''16 e'' d'' c'' | b'4 c''8 d'' | e''8 e'' f''16 e'' d'' c'' | b'4 b'16 a' gis' a' | "
             "c''8 r8 d''16 c'' b' c'' | e''8 r8 f''16 e'' dis'' e'' | b''16 a'' gis'' a'' b'' a'' gis'' a'' | c'''8 r8 a''8 b'' | c'''8 b'' a'' gis'' | a''8 e'' f'' d'' | c''4 b'4\\trill | a'4",
             "Wolfgang Amadeus Mozart, Sonata K. 331, 1783. Tempo ladder: ♩ = 60, 80, 100.", key="am", time="2/4", partial="4", bpl=4, tempo=60, tempo_word="Allegretto",
             src=MUT + "MozartWA/KV331/KV331_3_RondoAllaTurca (the top of the right hand, bars 1-24), in A minor as there; grace notes left out; the trill's two-note ending left out"))
    return U


# ------------------------------------------------------------------ tunes kept as the ABC text they were read from
_LILY_DUR = {4.0: "1", 3.0: "2.", 2.0: "2", 1.5: "4.", 1.0: "4", 0.75: "8.", 0.5: "8", 0.375: "16.", 0.25: "16"}
_KEYSIG = {"C": {}, "G": {"F": 1}, "D": {"F": 1, "C": 1}, "A": {"F": 1, "C": 1, "G": 1}, "F": {"B": -1}, "Bb": {"B": -1, "E": -1}}
_SEMI = [0, 2, 4, 5, 7, 9, 11]
def abc(text, key, unit, shift=(0, 0)):
    """ABC music (notes, lengths, | bars, > broken rhythm, - ties, (3 triplets, z rests, ^ = _ accidentals) to LilyPond.
    `unit` is the L: value in quarter notes (L:1/8 = 0.5). `shift` = (letter steps, half steps) moves the tune to another key."""
    sig, out, i, bar_acc, trip, pend = _KEYSIG[key], [], 0, {}, 0, None
    toks = re.findall(r"\(3|[\^_=]*[A-Ga-gz][,']*\d*/*\d*|[|>\-]", text)
    notes = []                                                    # [kind, letter, octave, alter, quarter length, tie, triplet]
    for t in toks:
        if t == "|": notes.append(["bar"]); bar_acc = {}; continue
        if t == "(3": trip = 3; continue
        if t == ">": notes[-1][4] *= 1.5; pend = 0.5; continue
        if t == "-": notes[-1][5] = True; continue
        m = re.match(r"([\^_=]*)([A-Ga-gz])([,']*)(\d*)(/*)(\d*)$", t)
        acc, ch, octs, num, sl, den = m.groups()
        ln = float(num or 1)
        if sl: ln /= float(den) if den else 2.0 ** len(sl)
        ql = ln * unit * (pend or 1.0); pend = None
        if ch == "z": notes.append(["rest", None, 0, 0, ql, False, trip > 0])
        else:
            L = ch.upper(); octave = (5 if ch.islower() else 4) + octs.count("'") - octs.count(",")
            if acc: bar_acc[(L, octave)] = {"^": 1, "_": -1, "=": 0}[acc[0]] * len(acc)
            alter = bar_acc.get((L, octave), sig.get(L, 0))
            notes.append(["note", L, octave, alter, ql, False, trip > 0])
        if trip: trip -= 1
    res, k = [], 0
    while k < len(notes):
        n = notes[k]
        if n[0] == "bar": res.append("|"); k += 1; continue
        def ly(n):
            d = _LILY_DUR[n[4]]
            if n[0] == "rest": return "r" + d
            li = "CDEFGAB".index(n[1]); midi = 12 * (n[2] + 1) + _SEMI[li] + n[3]
            nl = li + shift[0]; no = n[2] + nl // 7; nl %= 7
            al = midi + shift[1] - (12 * (no + 1) + _SEMI[nl])
            name = "cdefgab"[nl]
            if al == 1 and name in "eb": name, al = ("f", 0) if name == "e" else ("c", 0); no += name == "c"   # E sharp, B sharp: plain F, C
            assert -1 <= al <= 1, (n, al)
            return name + {1: "is", -1: "es", 0: ""}[al] + ("'" * (no - 3) if no >= 3 else "," * (3 - no)) + d + ("~" if n[5] else "")
        if n[6]:
            res.append("\\tuplet 3/2 { " + " ".join(ly(x) for x in notes[k:k + 3]) + " }"); k += 3
        else: res.append(ly(n)); k += 1
    return " ".join(res).strip(" |")

TUNES = dict(
  ash=("G", 0.5, "G2B2d2|B2G2G2|ABc2A2|F2D2D2|GABAGF|E2C2C2|D2G2F2|G6|GABcde|d2c2B2|ABcdcd|c2B2A2|GABcBc|B2A2G2|F2d2^c2|d6|G2B2d2|B2G2G2|ABc2A2|F2D2D2|GABAGF|E2C2C2|D2G2F2|G6"),
  georgia=("D", 1.0, "d/e/|f3/2e/ de|fA AA|Bd de|d4|F3/2G/ AA|BA Bd|e3/2d/ ef|e4|dd ef|gB B3/2B/|Ad de|f4|e2 ee|ef2e|d4-|de fg|a3f|a3f|d3/2d/ dB|d3f|a3f|a3f|e3/2e/ ef|e4|dd ef|gB B3/2B/|Ad de|f4|e2 ee|ef2e|d4-|d3"),
  plough=("A", 0.5, "AAAc efec|eaec efec|dedB cdcA|FB-BA GBB2|AAAc efec|eaec efec|decd BcAB|FAGB AAA2|aaaA aAeA|aAgA fAeA|dddB cccA|FBBA GBB2|AAAc efec|eaec efec|decd BcAB|FAGB AAA2"),
  minstrel=("G", 0.5, "D|G3A cBAD|B2d2g2fg|e2d2BcdB|A4G2zD|G3A cBAD|B2d2g2fg|e2d2BcdB|A4G2zd|g2f2e2fg|f2e2d3^d|e3BB2^d2|edefg3g|G3AcBAD|B2d2g2fg|e2d2BcdB|A4G2z"),
  soldier=("D", 0.5, "FG|AFDF AFDF|A2d4cB|AFDF AFDF|G2E4FG|AFDF AFDF|A2d4fg|afdf gece|d2d2d2 ag|fdfd fagf|ecec egfe|fdfd fagf|edcBA2ag|fdfd fagf|ecec egfe|fagf egec|d2d2d2"),
  staten=("D", 0.5, "AG|FDFG A2A2|defd c2Ac|B2GB A2FA|G2E2E2AG|FDFG A2A2|defd c2A2|d2d2 defe|f2d2d2 fg|a2fa g2eg|f2df e2A2|=c2c2 efge|=c2c2 efge|a2fa g2eg|f2df e2A2|d2d2 efge|f2d2d2"),
  liberty=("D", 0.5, "f2A2 f2A2|fgfe d2ef|g2B2 g2B2|gagf e2de|f2A2 f2A2|fgfe d2ef|gfed cABc|d2f2 d4|A2AB AGFE|DFAd f2d2|A2AB AGF2|E3F E2FG|A2AB AGFE|DFAd f2ef|gfed cABc|d2f2 d4"),
  haste=("D", 0.5, "A|AFG Aaf|ede fdB|AFA BdF|EEE E2A|AFG Aaf|ede fdB|AFA faf|ddd d2a|afa afa|bgb bgb|afa agf|eee e3|a3 f3|ede fdB|AFA faf|ddd d2"),
  offshe=("D", 0.5, "F2A G2B|ABA d3|F2A G2B|AGF E3|F2A G2B|ABA d2e|f2d g2f|edc d3|faf d2f|ege c2e|faf d2f|edc d3|faf d2f|ege c2e|d2g a2f|gec d3"),
  fisher=("F", 0.5, "c2|fcAc BdcB|AcAc BdcB|AcFc BdGd|AcFA G2 (3cde|fcAc BdcB|AcFc BdcB|ABcd efge|f2a2f2 ef|gece gebg|afcf afba|gece gaba|gfed c2Bc|dBFB dBfd|cAFA cAfc|dfed cBAG|F2A2F2"),
  arkansas=("D", 0.5, "D/E/F/D/ B,B,/D/|A,A,/B,/ DD|EE FF|D/E/F/D/ B,D|D/E/F/D/ B,B,/D/|A,A,/B,/ DA|d/c/d/A/ B/d/A/G/|F/D/E/F/ D2|a/g/f/a/ g/f/e/g/|f/e/d/f/ e/c/A|d/d/d e/e/e|f/e/d/f/ e2|a/g/f/a/ g/f/e/g/|f/e/d/f/ e/c/A|d/c/d/A/ B/d/A/G/|F/D/E/F/ D2"),
  sailor=("Bb", 0.5, "d/c/|B B,B, F/E/|D/B,/D/F/ B/d/c/B/|c CC c/B/|A/F/A/c/ fg/a/|b/a/g/f/ g/f/e/d/|e/d/c/B/ c/B/A/G/|F/B/A/c/ B/d/c/e/|d BB F/E/|D/F/B/F/ D/F/B/F/|G EE G/F/|=E/G/c/G/ =E/G/c/G/|A FF c/d/|eg/a/ g/f/e/d/|e/d/c/B/ c/B/A/G/|F/B/A/c/ B/d/c/e/|d BB"),
  morrison=("D", 0.5, "E3 BEB|EBE AFD|E3 BEB|dcB AFD|E3 BEB|EBE AFD|GBG FGA|dAG FED|Bee fee|bee fed|bee fee|fag fed|Bee fee|bee fed|gfe d2A|BAG FED|Bee fee|bee fed|Bee fee|faf def|g3 gfe|def g2d|edc d2A|BAG FED"),
  rickett=("Bb", 0.5, "F/G/A/|B/A/B/F/ D/F/B/d/|c/B/A/G/ F/A/c/e/|d/e/f/d/ g/f/e/d/|c/B/A/G/ F/F/G/A/|B/A/B/F/ D/F/B/d/|c/B/A/G/ F/A/c/e/|d/f/d/B/ c/e/c/A/|BBBz|f/d/d/B/ B/d/d/f/|g/e/e/c/ A/c/c/e/|f/d/d/B/ g/e/c/B/|A/B/G/A/ F/e/d/c/|B/A/B/F/ D/F/B/d/|c/B/A/G/ F/A/c/e/|d/f/d/B/ c/e/c/A/|BBBz"),
  garry=("G", 0.5, "g/f/|edc BAG|B>cB Bgf|edc BAG|A>BA Agf|edc BAG|B>cB B2d|def g2B|A>BA A2c|B/c/dB B/c/dB|B/c/dB d2g|c/d/ec c/d/ec|c/d/ec e2f|g2a b2a|g2e edB|def g2B|A>BA A2"),
)


SCALES = [("B♭ major", "bb", "bes'4 c'' d'' ees'' | f'' g'' a'' bes'' | bes'' a'' g'' f'' | ees'' d'' c'' bes' | bes'4 d'' f'' bes'' | f'' d'' bes'2"),
          ("E♭ major", "eb", "ees'4 f' g' aes' | bes' c'' d'' ees'' | ees'' d'' c'' bes' | aes' g' f' ees' | ees'4 g' bes' ees'' | bes' g' ees'2"),
          ("A major", "a", "a'4 b' cis'' d'' | e'' fis'' gis'' a'' | a'' gis'' fis'' e'' | d'' cis'' b' a' | a'4 cis'' e'' a'' | e'' cis'' a'2"),
          ("E major", "e", "e'4 fis' gis' a' | b' cis'' dis'' e'' | e'' dis'' cis'' b' | a' gis' fis' e' | e'4 gis' b' e'' | b' gis' e'2")]

GYM = [("Level 1", "c'4 r8 c' c'4 r8 c' | r8 c' c'4 r8 c' c'4 | c'8 c' r c' c' r c'4 | r8 c' r c' c'2", "Eighth rests.", "4/4"),
       ("Level 2", "c'8 c'4 c'8 c'4 c' | c'8 c'4 c'8 c'8 c'4 c'8 | c'4 c'8 c'4 c'8 c'4 | c'8 c'4 c'8 c'2", "Syncopation.", "4/4"),
       ("Level 3", "c'4. c'4. | c'8 c' c' c'4 c'8 | c'4 c'8 c'8 c' c' | c'4. c'4 r8 | c'8 c' c' c'4. | c'2.", "Six-eight time.", "6/8"),
       ("Level 4", "c'4 \\tuplet 3/2 { c'8 c' c' } c'8 c' c'4 | \\tuplet 3/2 { c'8 c' c' } c'4 \\tuplet 3/2 { c'8 c' c' } c'4 | c'8 c' \\tuplet 3/2 { c'8 c' c' } \\tuplet 3/2 { c'8 c' c' } c'4 | c'1", "Triplets against eighth notes.", "4/4"),
       ("Level 5", "c'16 c' c' c' c'4 c'8 c'16 c' c'4 | c'16 c' c'8 c'8 c'16 c' c'16 c' c' c' c'4 | c'8 c'16 c' c'16 c' c'8 c'4 c'16 c' c' c' | c'1", "Sixteenth notes.", "4/4"),
       ("Level 6", "c'8. c'16 c'8. c'16 c'4 c'8 c' | c'8. c'16 c'16 c' c' c' c'8. c'16 c'4 | c'4 c'8. c'16 \\tuplet 3/2 { c'8 c' c' } c'8. c'16 | c'1", "Dotted eighths, sixteenths and triplets together.", "4/4")]


# ------------------------------------------------------------------ a check that every bar adds up
DUR = {"1": 4.0, "2": 2.0, "4": 1.0, "8": 0.5, "16": 0.25}
def bar_lengths(music, time="4/4", partial=None):
    """Yields (bar number, beats found, beats expected) for every bar that does not add up."""
    num, den = [int(x) for x in time.split("/")]; want = num * 4.0 / den
    dur, bad, scale, grace = 1.0, [], 1.0, 0
    music = re.sub(r'\^?\\markup (?:\\italic |\\bold )?"[^"]*"', "", music)
    music = re.sub(r"\\repeat volta 2 \{|\\alternative \{ \{|\} \{|\} \}", " ", music)
    bars = [b for b in music.split("|") if b.strip()]
    for bi, bar in enumerate(bars):
        t, toks, i = 0.0, bar.split(), 0
        while i < len(toks):
            tok = toks[i]; i += 1
            if tok == "\\time": num, den = [int(x) for x in toks[i].split("/")]; want = num * 4.0 / den; i += 1; continue
            if tok == "\\tuplet": scale = 2.0 / 3; i += 2; continue
            if tok == "\\acciaccatura": grace = 1; continue
            if tok == "}": scale = 1.0; continue
            m = re.match(r"^(?:[a-g](?:is|es)?[',]*|r)(\d+)?(\.?)", tok)
            if not m or tok.startswith("\\"): continue
            if m.group(1): d = DUR[m.group(1)] * (1.5 if m.group(2) else 1.0)
            else: d = dur
            if grace: grace = 0; continue
            dur = d; t += d * scale
        first_or_last = bi in (0, len(bars) - 1)
        if abs(t - want) > 1e-6 and not (partial and first_or_last): bad.append((bi + 1, round(t, 3), want))
    return bad
