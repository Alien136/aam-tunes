# Change log

What changed for students, by version. The nightly builder adds lines under **Unreleased**; `tools/release.py --version X.Y`
moves that block under the new version when Alex says "ship".

- **Added**: something a student or Alex can now do.
- **Fixed**: something that was wrong and is now right.
- **Prevented**: something a check or the guard stopped before it reached a student. Say which check, and what would have broken.

## Unreleased

### Fixed
- Beginner Booklets, Starter Packs and Saxophone Book 2, generator only (7 Dec 2026, not republished: the PDFs students download are unchanged): on the cover of every edition that carries a play-along code, the signature "Alex" under the welcome text sat on the bottom edge of the cream box or under it, and in Book 2 the last line of the text ran out of the box and the signature touched the footer. The box is now as tall as its words and the signature, in every edition; Book 2's and the Starter Pack's welcome text is set very slightly smaller to fit. Only the cover changes.
- Page turns count each page's lines by what really fits (5 Dec 2026, test copy): every page was assumed to hold as many lines as the first. In a piece whose lines are not all the same height (the Pas de deux, bars 13 to 18 on a phone) the last line of a taller page was off the screen while the band played it. Also: on a box too short for two lines (a phone on its side) no line is taken out of the drawing. Checked on five screen sizes through all 74 bars; `--only heavy` now watches the first 20-odd bars on a phone.
- Welcome Booklets, generator only (6 Dec 2026, not republished: the PDFs students download are unchanged): on the Blues page the scale names over the Scale Choices staff ("Mixolydian", "Phrygian dominant", "Dorian"…) were set in a serif typeface that is used nowhere else in the book, at the size of the body text, so "Phrygian dominant" ran into "Dorian" and pushed it up against the chord symbols. They are now in the book's own typeface, smaller (9 pt), each clear of its neighbour and of the chords; the staff is the same size as the others on the page and its chord symbols match theirs. Alto, tenor and flute: only that page changes (page 23; flute 25).

### Added
- Blues Études Vol. 1 free samples (7 Dec 2026, library only): each edition's free-sample entry (alto, tenor, flute) now opens two études, 4 and 5, where it opened only Étude 4; the rebuilt sample PDFs print both. No tune changed (all 24 Vol. 1 tunes regenerate byte for byte), no code changed, and the entries stay locked by their codes.
- My tunes: the way home, a search box and the code box are at the top of the list and stay there while it scrolls (5 Dec 2026, test copy; Alex: reaching them meant scrolling past every PDF). The search shows from 8 tunes up and matches a tune's name or the line under it. Check: `--only libtop`.
- Added (test copy): **lead sheets: chords, the band, and repeats.** Alex wants to scan a lead sheet and get the melody, the chords and the repeats in the player. The scanner reads the melody and the repeat signs but no chord names, and its endings cannot be trusted, so a scanned one-line tune has one more button, **Chords & repeats** ("+ Chords" on a phone). It opens a panel in place of the play bar, one bar at a time: type the bar's chords as printed ("Dm7 G7"; Enter goes to the next bar; a dot holds a chord a beat longer; an empty bar keeps the chord before), and mark where a repeat starts and ends and which bars are a first ending. Each entry is said back as it will be played ("Dm7 for 2 beats, G7 for 2 beats"); a name that cannot be read keeps you on its bar and says why. Done writes the tune again: the chords over the melody as printed (and moved to concert pitch for the band on a transposing instrument), a Chords page beside the Notes page, the band with its styles in 4/4 and 3/4, and repeats written out in full (a repeated section twice, a first ending the first time only). A repeat sign the scanner got wrong is switched off in the same panel. A MusicXML file with chord symbols, repeats and endings has them read with no typing. Fix notes keeps working on a written-out tune (a repeated bar on the page opens its bar of the reading). On a phone the page tabs get a line of their own above the buttons. Not yet: chord names read from the photo, D.S. and coda, three chords in a bar of four, slash-chord bass notes in the band, repeats in a scanned piano piece. Check: `--only lead`.
- Changed (test copy): **the scan form asks for a code once.** Alex could not remember his code, and it was typed for every scan. A device that opened the player from a link or QR code with a code in it, typed a code in the code box, or had a code taken by the reader, is not asked again: the form says "Your code is remembered on this device" with a Change link. A code the reader refuses is forgotten and asked for again. The teacher code is used while the page is open but never kept on a device. The field also takes a scan phrase (below), with spaces and in any case.
- Added (reader service, version 5; live only after Alex runs the build trigger): **a scan-only phrase.** The service accepts a phrase that is easy to remember and opens nothing in the player; only its fingerprint is in `scan/app.py` (`SCAN_ONLY`, or the `AAM_SCAN_HASHES` setting). It has the same 40 pages a day as any code.
- Added (test copy): **piano pieces in your own music.** A score with two staves, from a photo or from a MusicXML file, used to be refused ("the player reads one-line melodies"). It now opens as a piano piece like the library's: both staves drawn, Right hand and Left hand buttons, Learn one hand at a time, loops, start here and the metronome as on any tune. The scan form has "Piano (both hands)", but two staves decide whatever is chosen (and a one-staff page stays a one-line tune). Each hand is read as its notes with where they start: chords, two voices on a staff, ties (also when the scanner draws one as a slur), triplets, a hand that changes clef, pick-up bars, several pages. Each hand is DRAWN as one line of rhythm, the way the library's piano pieces are, so a note held under moving notes is drawn short; it sounds its full length, and the note under the music says so. A dotted rhythm over triplets is drawn inside the triplet. Tested against the library's checked copies: our Minuet in G page as a tilted, shadowed, blurred phone photo gave 64 of 64 right-hand and 37 of 37 left-hand notes (start, pitch and length); the first page of the Moonlight Sonata the same way gave 150 of 156 and 40 of 44. Not yet for piano: Fix notes (a hand is chords and voices, not one line), repeats, pedal, fingering, grace notes, a clef change in the middle of a bar. Check: `--only piano`.
- Changed (test copy): Learn is also offered where one sounding note sits a twelfth of a beat from its written note (a dotted rhythm drawn inside a triplet). This only runs where Learn would otherwise have been refused.
- Fixed (test copy): a scanned bar in 6/8 with a dot it had no room for (the scanner took an accent or a staccato dot for one) came out with an invented triplet beside the dotted note. If taking the dot off one note makes the bar add up, the dot goes, and the note under the music names the bar; a triplet of eighth notes is no longer looked for in 6/8, 3/8, 9/8 or 12/8. In 2/4, 3/4 and 4/4 a missed triplet is still tried first.
- Added (test copy): **Fix notes.** A scanned tune has one more button beside Learn and Play through. It opens a panel in place of the play bar that shows ONE bar, large, exactly as it was read. Tap a note and it is named ("Eighth note, F♯"); tap a second note straight after and everything between is selected ("6 thirty-second notes"). Two picture buttons show the next longer and the next shorter note value; the row under them moves the note a half step up or down, adds or drops a dot, makes or undoes a triplet, turns it into a rest, deletes it, or adds one. The bar's beats are counted as you go ("4½ of 6 eighth notes: too few"), Undo steps back, and "Hear this bar" plays it. The page behind marks the bars that do not add up in amber and the ones already fixed in green; tapping a bar there opens it. Done writes the tune again and opens it afresh; Cancel keeps nothing. A page added later keeps the bars fixed by hand. Booklet and library tunes do not have the button. A scan made before today works too: its reading is made again from its kept pages. Not in it: slurs, dynamics, time signatures, moving a note to another bar.
- Changed (test copy): the reader for a student's own music is now two steps, reading and writing (`writeBars`, `build`), so a reading can be changed and written again. Every test file and Alex's two pages give the same tune as before, byte for byte.
- Fixed (test copy): every bar on the page had a dashed outline when a tune opened (in the test copy since this morning's "start here"): the start mark was switched with a value that was sometimes neither true nor false, which flips it. A check now looks at the page before any bar is tapped.
- Added (test copy): **start here.** A tapped bar is where the music starts, and it plays on to the end (it always did, but nothing on the page said so). The bar now gets a round button: tap it to switch between "from here to the end" and "loop from here" (then tap the loop's last bar); tap it again and the same loop comes back. A small x beside it goes back to the whole tune from the top. A press that is held and let go on one bar counts as a tap (it used to make a loop of that one bar, which is what Alex kept getting on his phone). Press, hold and slide still makes a loop.
- Fixed (test copy): **a blank page of music until it was scrolled** (Alex's iPhone, his audition piece). On a line with a time or key signature later in it (a change, or the warning one at the end of a line), the first bar's box was given a width below zero: the bar could not be tapped or lit, and on an iPhone the white cover under the last whole line slid over all the music. The box now starts after the signs at the START of its line only, and the cover ignores a line it cannot measure. This came in with yesterday's meter changes; a key change in the middle of a line had the same fault before.
- Added (test copy): **a piece can change meter.** The player's clock no longer takes every bar to be the same length: each bar has its own (a tune's `meters` table), and the click, the count-in (two bars of the bar you start on), loops, the cloud, Learn and Play it through all follow it. A student's own music that goes 3/4, 6/8, 2/4… is now **one tune** with each new time signature drawn at its bar; a scan used to be cut into a tune for each meter, and a file was refused. New meters for own music: 3/8, 9/8 and 12/8. The "Part 1 of 5" switcher added earlier today is gone with the parts. Not yet: a tempo change inside a piece (one tempo for the whole tune; the number shown is for the opening meter's beat).
- Added (test copy): **a scan's time signatures are checked against its bars.** The scanner misreads some time signatures and misses others, but it reads the notes well, and the notes say how long each bar is. A signature that was read stands unless the bars after it mostly add up to another length; where none was read, a run of bars of another length is a change (three beats: 3/4 or 6/8 by where the long notes fall). Alex's two audition pages: 117 bars, one tune, seven meters, 4 bars flagged; before, 5 parts and 14 bars flagged. The note under the music lists the time signatures with their bars.
- Fixed (test copy): with the metronome on and a start in the middle of a piece with repeats, the count-in's clicks could sound again the next time through the same bars; they now belong to that start only.
- Fixed (test copy): a scanned page with a few bars in another clef (a piano cue in bass clef) lost every part of the piece ("not in treble clef"); in a scan those bars are now left as rests and named under the music. Found with Alex's two audition pages: 1 part of 5 was kept, now all 5.
- Fixed (test copy): Learn was not offered on a piece with five notes to a beat: the fifth note fell just off Learn's timing grid, and one unmatched note hides Learn. A note now takes the nearest free place within two steps of the grid.
- Fixed (test copy): when a scanned piece is split into parts and some parts cannot be read, the note under the music now names each missing part, its bars and the reason. They were dropped without a word (Alex scanned two pages and got "1 of 5" with no parts 2 to 5).
- Added (test copy): **a Close button at the top of the My tunes list** (Alex: the only ways out were choosing a tune or going home; tapping outside the list also closes it, but nothing said so).
- Added (test copy): **scan pages wait in a numbered list.** Each photo chosen or taken appears as "Page 1", "Page 2"… with a small picture, arrows to move it and a button to take it out; "Add another page" adds more (the camera works one page at a time); nothing is sent until "Read these N pages" is tapped (Alex: the order came from the phone's photo picker and nothing showed it).
- Added (test copy): **a waiting screen while pages are read**, with a spinner, the page being read and "Keep this page open until it finishes"; the screen is kept awake where the phone allows it. Fixed with it: leaving the browser for another app cut the answer off and the player said "The reader did not answer (200)"; it now says the reading stopped because the page was left, and a page already read is kept, so a second Read carries on from the page that was interrupted.
- Added (test copy): **a scan can be several pages.** Choose up to 8 photos together, in order, and they are read one after another and joined into one tune; or open a scanned tune and tap "Add the next page to this tune". The pages' readings are kept with the tune on the device so the whole piece is read again as one each time.
- Fixed (test copy): in 6/8 the count-in on the screen showed three circles (three quarter notes) while the click counted two; it now counts two, and so does cut time. The tempo in 6/8 is shown, stepped and chosen for the dotted quarter note, as a printed part gives it: "dotted quarter = 84" reads 84, where it read 126.
- Changed (test copy): a student's own music opens at the tempo its file gives, and at 60 clicks a minute when it gives none (it opened at six tenths of 80: "48"). The audition exercises open at the first tempo printed for them (50 and 52, were 51).
- Added (test copy): **Eighth notes: even or swing.** A piece with no band now starts with even eighth notes unless it comes from a jazz booklet (the Welcome Booklets, and anything named blues, jazz or lick), and a switch in the practice settings ("Eighth notes: even" / "Eighth notes: swing") changes it; the choice is remembered for each tune. Until now every such piece was played with a swing, Ode to Joy and the classical pieces included. With a band the style decides, as before. No switch in 6/8 or where a line has no off-beat eighth note.
- Fixed (test copy): music in 6/8 was played with a swing, which made the second beat of every bar late (the player delayed every "off-beat" eighth, and in 6/8 the fourth eighth is a beat). 6/8 is now always played evenly, and so is a student's own music, scanned or added from a file. Found by Alex listening to his first scan.
- Beta (test copy only): a scanned page is read forgivingly. Small cue notes over a rest are left out; five notes to a beat and triplets are found from the bar's arithmetic when the scanner missed the little number; thirty-second notes are written; a bar that still does not add up is kept as well as it can be and named under the music; a page that changes meter becomes one tune for each meter ("Name (1 of 2)"). Found on Alex's first real scan, which was refused for "two voices" because of piano cue notes.
- Beta (test copy only): **Scan a page.** In My tunes, under "Add my own music": choose the instrument the part is written for, name the piece, type a play-along code, take or choose a photo of one page. The photo goes to the reader service (`scan/`), which answers with the notes and keeps nothing; the tune is kept on that device only, with a line under the music saying a scan can misread a note. A refusal (wrong code, no music found, daily allowance used) is shown in plain words; when the reader is busy the player waits and asks again.
- Beta (test copy only): "Add my own music" now reads 6/8 and cut time, a change of key in the middle of a piece (the new key signature is drawn at its bar), and tempos given for a dotted quarter, a half or an eighth note. A change of meter is still refused: the player's engine counts one meter for a whole tune.
- Audition practice exercises, Edition 2 (6 Dec 2026): every exercise now has dynamics and hairpins, on the page and in the player (the same marks, written into the player's notation).
- Alto sax audition piece 1: practice exercises (6 Dec 2026): a new four-page booklet with its own code (`audition-piece-1-alto`). Nine original exercises for an audition solo's demands (soft long tones, D minor and F major in a slow three, two to five notes to a beat, chromatic runs, 6/8 tonguing, sequences, measured trills, changing meter); seven are in the player (`audition-1-alto-*`), two are on paper only (five to a beat, changing meter). Built by `tools/build_audition.py`. Nothing in it comes from the solo, which is in copyright and is not named.
- Beethoven, Moonlight Sonata, 1st movement (6 Dec 2026): `classical-beethoven-moonlight-1`, the whole movement (69 bars, both hands) from the Mutopia Project's edition (CC BY-SA 2.5, credited in the tune's source). First piece with a printed page: new `tools/print_score.py` engraves the edition itself in the house look (every slur, dynamic, fingering and word the edition has), with a play-along QR code on page 1.
- Score pieces draw eighth-note triplets as triplets (they were drawn as tied pairs of triplet sixteenths): Moonlight, and the triplet bars of the Brahms Waltz and the Pas de deux, republished. A sixteenth after a dotted note against triplets is drawn as the second half of the third triplet and sounds in its real place.
- `tools/score_from_ly.py` spells every note as the edition does (B sharp, not C): a listener writes down each note's name while LilyPond runs. `convert-ly` now really runs on old editions (it was called with an option it does not have).
- Brahms, Waltz in A flat, Op. 39 No. 15 (5 Dec 2026): `classical-brahms-waltz-op39-15`, Brahms's own two-hand version complete (44 bars), taken from the Mutopia Project's LilyPond edition with the new `tools/score_from_ly.py` (LilyPond's own MIDI, sorted into voices per bar).
- Brahms, Lullaby (Wiegenlied) Op. 49 No. 4, for piano (5 Dec 2026): `classical-brahms-lullaby`, on the `score-reader` shelf. Taken note for note from the OpenScore Lieder edition (CC0) with the new `tools/score_from_xml.py` (a digital score straight to a written score, no picture reading): the voice's tune in the right hand over Brahms's own left hand, his two-bar introduction kept. `tools/score_verify.py` now draws ties across bar lines and accepts a score marked exact.

### Prevented
- Welcome Booklets could not be built at all since 29 Nov (found 6 Dec by the booklet's own page-count guard, before anything was republished): the new Voice-Leading Chorus section of the chord & scale studies is on by default, and the booklet's Blues pages are made by the same generator, so the Blues grew to three pages and `build_book.py` stopped. Had the guard not been there, the next republish would have given students a Blues with a half-explained extra section, a third page and a contents page out of step. The section is now switched off for the booklet (pages identical to the 28 Nov build, every pixel), and a new 15-second check, `python3 tools/check_welcome_blues.py`, is to be run after any change to `gen_study.py`: two pages and only the book's typefaces, in all three editions.

## v1.7 · 2026-12-05

### Added
- The microphone is given back when the student leaves (5 Dec 2026): another tab, another app, a locked phone or a closed page closes whatever was listening (Tuner, Learn the notes, Play it through) and releases the microphone, so a video call can use it; coming back says it was turned off. A red "Microphone on" sign shows under the title for as long as the page holds it. (A student's Teams call lost its microphone after using the player.) Check: `--only micleave`.
- A loading screen while a tune opens (5 Dec 2026): the tune's name, a turning ring and "Opening the music…" are on the screen before the music is drawn, so a long piece no longer leaves the previous page showing. The music is also drawn once at start-up instead of twice: the Pas de deux opens in about two thirds of the time (12.4 s to 7.6 s on a simulated slow phone). Check: `--only splash`.
- Long pieces play smoothly (5 Dec 2026, test copy): on the 74-bar Pas de deux (about 16,000 drawn shapes) the page was busy the whole time the band played and froze at every page turn. Four changes: the blue cloud is now its own layer under the drawn music instead of a shape inside it; on a page with more than 5,000 shapes the cloud steps instead of gliding and only the lines of the page being played stay in the drawing (all come back when the band stops); the page-turn overlay copies only the lines it shows instead of the whole piece; the bar and chord labels are written only when they change. Measured in the test browser at tempo 240: busy time 10.0 s of every 10 s down to 1.8 s; with a chip four times slower, 21.6 s of long pauses in 24.5 s down to 0.2 s. Check: `check_features.js --only heavy`.
- Score reader (5 Dec 2026): the whole Nutcracker Pas de deux (Andante maestoso, 74 bars) is written, checked and in the player (`score-nutcracker-pas-de-deux`). 54 bars pass both checks; 20 were settled by eye (17 of them on the last page, which only one engine read). The written score is kept in `scores/score-nutcracker-pas-de-deux.verified.json`. `tools/score_verify.py` now ties a note that starts or ends inside a triplet.
- Blues Études Vol. 4, draft 2 (4 Dec 2026): six étude tunes republished by `tools/publish_etudes.py` after the CPO's revision (`be4-2` and `be4-6`, alto, tenor and flute: changed notes and accents in a few bars); slugs, library entries and codes unchanged, still locked.
- Blues Études Vol. 4, Soul Jazz (3 Dec 2026): 24 étude tunes (`be4-1` to `be4-8`, alto, tenor and flute) and six library entries (a book and a free sample per edition), written by `tools/publish_etudes.py` from the CPO's volume data; locked by their codes, so nothing shows for a student until a code is given out.
- Score reader, step 3 (2 Dec 2026): `tools/score_verify.py`. `sheet` prints what the two engines read for each bar, left to right; `check` tests the written score (`verified.json` beside the readings: every voice adds up to the bar, every written note was read by an engine, no note both engines read is left out) and writes a review page with the scan beside the redrawn bar, a play button and a correction box per bar; `publish` puts the verified bars in the player as a two-hand piece on the code-locked shelf `score-reader`. First piece: Tchaikovsky's piano version of the Nutcracker Pas de deux, bars 1 to 10 (9 verified by both checks, 1 by eye).
- Sight-reading page (2 Dec 2026): a new page of its own, `sight/sight.html` (test copy; `sight/loader.html` is pasted once on /sight-reading; released copy `release/sight.html`, written by `tools/release_sight.py`). A new line every time, made on the device from what each booklet unit has taught (`tools/build_sight.py` reads the notes, note lengths, rests, meters, keys and dynamics of every unit from the booklet generators: saxophone 19 levels, flute 9). The student plays it once with the click; every note is marked green, amber or red with a score, as in Play it through. Three first tries at 85% or more offer the next level. A link opens one exact line (`?i=alto&l=5&b=4&n=12345`). The microphone is released when the tab is hidden and 45 seconds after the last take. Checks: `node tools/check_sight.js`.
- **Play it through** (on every one-line exercise, beside Learn the notes): two bars of count-in, then the student plays the whole line in time while the band plays and the melody stays silent. The microphone marks every note green (right note, in time), amber (right note, early or late) or red (wrong note, or nothing heard), with a score, how many notes were right and how many in time, and the best score kept on the device. Tap a marked note to hear what happened there ("you played F♯", "late by 0.25 s"). The take is recorded: **Hear your take** plays it back and **Save take** shares or downloads it (named with the tune, score and date) to send to the teacher. A steady delay from the equipment is measured from the take and not counted against the student. Checked by `check_features.js --only playthrough` (a clean take, two wrong notes, one late note).
- **Book 2 time signatures**: 6/8 tunes click on the dotted quarter and cut-time tunes on the half note (test copy; the tunes already show their own time signature in every copy).
- **Blues Études Vol. 2**, Étude 8 (Fast Company): the fast runs in bars 13, 16, 18, 20 and 23 now show jazz articulation (short slurs into the beat, accents on the top notes) in place of one long slur, as in the rebuilt PDF. Notes and rhythm are unchanged; three tunes republished (`be2-8-alto`, `be2-8-tenor`, `be2-8-flute`), still locked by each edition's code.
- Beta (test copy only): the band has an **electric bass** on file (a Squier Jazz Bass, free to use, 14 notes in three loudness layers and two takes). No style uses it yet: it is there for the Pop, Funk, Salsa and Reggae styles to come, and the player fetches it only when a style asks, so nothing extra is downloaded by anyone today. To hear it, Alex adds `&bass=electric` to a band tune's link in the test copy: every style then plays its bass line on the electric bass. A released player ignores that.
- Beta (test copy only): the band has **hand percussion** on file: congas (high, middle and low drum, open and muted), bongos, claves, an egg shaker and a tambourine, 59 small recordings, free to use. No style uses them yet: they are there for Salsa, Pop, Funk and Reggae. The player fetches them only when a style asks, so nobody downloads anything extra today. Nothing to hear in the player until the first such style is built; an audition recording of every sound went to Alex in the chat.
- Beta (test copy only, until Alex has tried it): **assignment links.** On a device opened with the teacher's code, Practice settings has "Make an assignment link". It makes one link from what is on the screen: the line, the tempo, the looped bars, and how to practice it (Play along, Learn the notes or Play it through). Opened on a phone that already has the booklet, the line comes up at that tempo with those bars looped and a note, "From your teacher: Play along, bars 5 to 8, at ♩ = 84", with a Start button that starts that way of practicing. The link holds no code. A released player ignores these links and has no button until `ASSIGN_LIVE` is set. Checked by `check_features.js --only assign`.
- Beta (test copy only): **Learn the notes follows either part of a duet.** On the 26 duets (Beginner Booklets for alto, tenor and flute, and Book 2's "Two voices"), tapping Learn asks "Which part?": Part A (the upper staff) or Part B (the lower staff). The blue cloud and the green notes are then on that part's staff, and the message starts "Part B." Start again repeats the same part. Before, Learn followed part A only. Playback, the Part A / Part B on-off buttons and Play it through (which marks part A) are unchanged; a solo with a piano part (Jupiter, the Christmas tunes) is not asked. Checked by `check_features.js --only duet`.

### Fixed
- Booklet generator, 5 Dec 2026 (not republished: the PDFs students download are unchanged until Alex answers the republishing question): in the glossary of the Beginner Booklet, the Starter Pack and the Flute Beginner Booklet, the heading "Whole, half and quarter notes" pushed its amber "Unit 1" tag apart, with the "1" alone on a line of its own. A heading too long for its column is now set slightly smaller (never under 8 pt) and "Unit" and its number can no longer be split. Only the glossary page (34) changes; Book 2 is unchanged.

### Prevented
- Sound build, 30 Nov (before any style used it): the percussion pack's own list has the high and low conga the wrong way round (its "Conga high" key plays the low drum). A Salsa bass-drum part written from that list would have had its two drums swapped. `tools/build_sounds.py` now measures the three congas and stops unless they come out high, middle, low; the names in `sounds/v3` follow the measured pitch.

## v1.6 · 2026-11-28

### Added
- **The public demo card opens with a note, "How my students practice"**: every lesson ends with a practice PDF that opens in the player; learn the notes, play along, speed up. It shows a real picture of Learn mode on a saxophone line (played notes green, the next note in the blue cloud, its fingering beside it).
- **On a phone the demo opens inside the page, exactly one screen tall**, so the title and the play button are both in view; on a computer it opens in a window over the page. While it is on screen it tells the page (`html.aam-demo-on`), so a page can put its own pinned buttons away.
- **The demo's guide starts every time the card is opened from the note** (a visitor, not a student), ends on "tap a tune here to try another one", and does not start again on each tune. Students' once-per-device tour is unchanged.
- **Tune names in the demo's top row show whole or not at all**, with an arrow that brings the next ones and returns to the first. The row re-checks itself whenever its width changes.
- **The five demo songs use plain major and minor chords** (live since 27 Nov; the blues riff keeps its 7ths).
- **Blues Études Vol. 3 (Cool & West Coast)** in the library: 8 études for alto, tenor and flute (24 tunes, `be3-1-alto` … `be3-8-flute`), with a 2-étude free sample per edition. Locked by each edition's code, so nothing changes for students until Alex gives a code out.
- Beta (test copy only, until Alex has listened): a **Gospel Shuffle** band style in the Blues group, a slow 12/8 feel: every beat split in three on the hi-hat, kick on 1 and 3, snare on 2 and 4, rolling triplet chords on the piano, a bass that answers with a pick-up on the last triplet and steps into the next chord. The written line swings in the same triplets. Pick it from the style button under the title of any band tune in 4/4, and slow the tempo to about 50 to 70.

### Fixed

### Prevented
- The release check's walk through the public demo card (tap the card, the band opens, it plays, nothing is cut off) was failing on main as found on 27 Nov: since 26 Nov the card opens with a note on how students practice, and the check still expected the band straight away. A release review would have stopped on it, and until then nothing was checking that the demo opens and plays at laptop and phone size. The check now taps "Start playing" first. Nothing was wrong with the demo itself.
- Saturday style pass, 28 Nov (booklet generator only; no released PDF was republished, so nothing changes for students yet): the Welcome Booklet's Blues page now has a clear gap between the Scale Choices entries. The first value tried looked right in the alto edition and pushed the tenor and flute editions onto a third page, which would have moved the fingering chart and made the contents page wrong. `tools/build_book.py` now stops the build when the Blues is not exactly two pages; the gap was then set to a value that fits all three editions.

## v1.5.2 · 2026-11-24

### Added
- Theory flash cards: **Clarinet** takes the place of Other (treble clef, Name the note). Fingering cards for clarinet come with the clarinet booklet.
- Beta (test copy only, until Alex has listened): a **Jazz Ballad** band style in the Jazz group: the bass in two (half notes, now and then a step into the next chord), a very quiet ride cymbal, hi-hat on 2 and 4, soft snare strokes on 2 and 4 standing in for brushes, and long held piano chords, with swung (triplet) eighths. Pick it from the style button under the title of any band tune in 4/4.

### Fixed

### Prevented

## v1.5.1 · 2026-11-23

### Added

### Fixed
- Theory flash cards: the box keeps one size whatever instrument or level is picked. The Clef row stays on screen for saxophone and flute (showing Treble, the clef they read), and room is kept for the level note and your best score.

### Prevented

## v1.5 · 2026-11-23

### Added
- F Blues (alto) rebuilt with a Sample Solo (5 pages); the player's Solo tab now holds it. Same link and code.
- The blank **Solo** tab is gone from every tune, in the live player too (17 tunes carried it). A tune gets a Solo tab back when it is rebuilt with a written Sample Solo; Fly Me to the Moon is the first.
- Chord & scale studies get a **Sample Solo**: a written chorus with the guide tones (3rd and 7th) in blue on beats 1 and 4, arpeggio notes between them in the first half and scale notes in the second. It replaces the blank "Your Chorus" page in the PDF and is the study's Solo tab in the player. First study: Fly Me to the Moon (piano).
- Beta (test copy only): the blank "Your solo" page is gone from the player; the Sample Solo's guide tones show in blue.
- Seven more band styles, approved by Alex on 22 Nov: Slow Swing, Samba, Afro-Cuban, Shuffle Blues, Soul Jazz, Jazz Waltz and Ballad in 3. They are in the style picker for everyone from the next release; Going Home plays with the band in 3.
- Beta (test copy only, and hidden in a released player until Alex has tried it): **My music, first step.** In My tunes, "Add my own music" takes a MusicXML file (.musicxml, or compressed .mxl) from the device and turns a one-line melody into a tune: the notes on the staff, Play with the click at any tempo, Hear it, Learn. Reads treble clef in 2/4, 3/4 and 4/4: key signature, accidentals, dotted notes, ties, triplets, sixteenth notes, a pick-up bar, and the transposition for saxophones, clarinet, trumpet and flute. The tune is kept on that device only; nothing is uploaded, and Analytics is told "my-music", never the tune's name. A file it cannot read whole (a piano score on two staves, two voices, 6/8, a bar that does not add up) is refused with the reason. "Remove this tune from this device" takes it off again. Not yet: piano (both hands), chord symbols with the band, repeats, MIDI files, the share file a teacher can send.
- Blues Études Vol. 1 and Vol. 2 are in the player's library: 8 études each, for alto sax, tenor sax and flute (48 tunes), written for each instrument as the PDF prints them, with the band, and locked by a code per edition (nobody has the codes yet). Made by the new `tools/publish_etudes.py`, which the product bots now use for every étude volume.
- Beta (test copy only): Learn mode follows lines with long runs of triplets or sixteenth notes. Before, a bar of triplets drifted by a hair and Learn was not offered on 20 of the 48 études.
- Beta (test copy only): **less on the screen.** A line printed in a booklet no longer shows the key button or "Through the keys" (it is played in the key on the page). The repeats button has left the play bar: the number of repeats is in the settings, with the one-line hint about tapping and looping bars. **My tunes** is a small icon. The "How it works" list is replaced by one button, **Show me around**, which replays the tour.
- Beta (test copy only): the three speeds in the tempo popup carry their musical term, worked out from the number (for example Andante · 76, Moderato · 96, Allegro · 116). Under 60 Largo, 60 Adagio, 72 Andante, 92 Moderato, 112 Allegro, 140 Vivace, 168 Presto.
- Beta (test copy only): every line now plays **twice** by default (it was once). The repeats button still changes it.
- Beta (test copy only): the **Tuner** has moved off the play bar into the settings, since it is used once or twice in a practice session.
- Beta (test copy only): a cleaner Learn bar. It starts with one short line and one button, Fingering. The Learn button reads Stop while Learn is on. Skip note appears only for a note that will not go (three wrong tries, twenty seconds on it, or nothing heard). Start again and Next line appear when the line is finished. Level (Forgiving or Strict) has moved into the settings.
- Beta (test copy only): **Learn starts in one tap.** No microphone check first: the player works out the room's level and how sharp or flat the student sits while they play, and keeps it. If it hears no clear note for twelve seconds it says so and offers a **Check microphone** button, which runs the full two-step check. The Tuner still has the full check.
- Beta (test copy only): the Tuner and "hear the notes" have moved to the play bar as icons: a gauge with a needle beside the metronome, and a speaker that is blue when on and struck through when off (the speaker then moved to the foot of the music, on the right). Learn stays above the music, on the right beside Next.
- Beta (test copy only): a **Next** button beside Hear it, Learn and Tuner on every booklet line: one tap goes to the next line of the booklet.
- Beta (test copy only): the tour is now six notes in practice order: the instrument the booklet is written for (and how to get another), Learn, Play, tempo, Next, the title.

### Fixed
- Beta only: the test copy now stays the test copy when you move to another line (Next, the contents list, My tunes). It used to drop back to the released player.
- Beta only: the music is laid out again whenever the Learn bar changes height, so the last line is no longer cut off when the finished message appears.
- Beta only: the Learn level (Forgiving or Strict) is in the settings whenever a line has Learn, not only while Learn is running.

### Prevented
- The feature check for the blue cloud went red on main on 23 Nov, after the blank Solo page was removed from every tune: one step of the check opened that page (the only page with an empty right hand). Nothing was wrong for a student. The nightly builder found it before pushing, and the step now checks the study's next page and that no blank Solo tab is shown.

## v1.4 · 2026-11-22

### Added
- Beta (test copy only): the "download the booklet" link (`&pdf=1`) now opens a small card with only the booklet's name, the download button and "Now play along", in place of the full contents list. "See every line in the booklet" opens the list.
- Beta (test copy only): a first-visit tour of four short notes (Play, tempo, Learn, the title) for someone who arrives with a free Starter Pack and no teacher's code. It shows once for a device, never blocks a tap, and can be skipped. `&tour=1` on a link shows it to anyone.
- Beta (test copy only): **note flash cards**, the first piece of the theory arm, at `/theory/?beta` (its own page). Free, no code screen. Pick an instrument, a card (name the note, find the piano key, find the saxophone or flute fingering, or find the note on the staff from a key or fingering), a clef and a level (2, 3 or 4 answers; ledger lines; sharps and flats). A 60-second sprint or 20 cards with no timer. Missed notes come back more often; scores stay on the device.
- Beta (test copy only, until Alex has listened): a **Soul Jazz** band style (even eighths, backbeat on 2 and 4, a bass riff) for tunes like Cold Duck Time and Mercy, Mercy, Mercy. Those two tunes open with it in the test copy; students keep Bossa Nova until it is released.
- Beta (test copy only): the band can play in 3/4. Two styles in three, **Jazz Waltz** (swung) and **Ballad in 3** (straight). A tune in 3/4 is offered only the styles in three, and a tune in 4/4 only the styles in four. Going Home's four exercises play with the band in the test copy; students keep the click until the styles are released.
- Beta (test copy only): **Learn mode has two levels, Forgiving and Strict.** Forgiving is Learn mode as it was: a clear note counts even when it is a little flat or sharp. Strict asks for the note in tune (within 30 cents) and held twice as long; a right note out of tune is never called wrong, the player says "Right note, but flat: bring it up a little." The first-time microphone check chooses: a steady long note in a quiet room starts on Strict, a wavering note or a noisy room on Forgiving. A "Level" button in the Learn bar changes it, and the choice is remembered on the device. Piano pages have no levels. Students who already did the microphone check stay on Forgiving until they change it or check the microphone again.

### Fixed

### Prevented

## v1.3 · 2026-11-21

### Added
- Flute lines (the new Flute Beginner Booklet) show the flute fingering chart in the tuner and in Learn mode, the same diagram as the printed booklets, from low C to high G. A right note in the wrong octave says "Same fingers: change the speed of your air."
- The booklet's PDF button is now first in the contents list ("Download the booklet (PDF)"), above the search box. A link that ends in `&pdf=1` opens the player with that list open and the button marked, for the "download the booklet" link in the Starter Pack emails. Analytics records whether a download came from the link or the list.
- Tunes written at concert pitch (the free demo tunes) show an instrument under the title, and tapping it lets the reader choose theirs: piano, flute, clarinet, tenor or alto saxophone. The page is rewritten for it, the choice is remembered, and the tuner and Learn mode follow it (Learn accepts the right note in any octave).
- The public demo on the lessons page uses the same instrument button, with trumpet added, in place of its small "I play" menu. The page changes at once, without reloading the tune, and Analytics records which instrument was chosen.

### Fixed
- On an iPad or iPhone the microphone check could "pass" while the player heard nothing: Safari can leave the sound engine asleep when it is started after the permission question instead of during the tap, and a sleeping engine delivers pure silence. The engine is now started inside the tap, the listening chain reaches the speakers at zero volume (Safari only runs a chain that does), and the first-time check hands the same live microphone to Learn mode instead of closing it and opening a second one.
- A microphone that is on but silent is no longer mistaken for a quiet room. The check stops and says so ("no sound is reaching the player"), the next tap anywhere wakes the engine, Learn mode shows the same message, and Analytics records it (`aam_mic_silent`).
- Opened from the home screen, the play bar sat too close to the bottom edge of the phone and was partly cut off. It now keeps clear of the edge.
- Beginner Booklet and Starter Pack, page 28 (alto and tenor): the green SCALE label on line 116, "C major arpeggio, two octaves", was printed over the line's tick box. The generator now sets a heading that is too long for its space slightly smaller, so it stops short of the box. Fixed in the generator; the PDFs students download still show the old page until the booklets are republished.

### Prevented
- Booklet generator (`cell` in `tools/build_beginner.py`): it now refuses to build when a line's title and label cannot fit beside the tick box even at the smaller size. A clarinet, flute or piano book built from the same generator cannot print a label over a tick box.

## v1.2 · 2026-11-20

### Added
- Free Saxophone Starter Pack (alto and tenor): the Beginner Booklet under its own code, with a last page inviting the free first lesson. It opens the same play-along lines as the Beginner Booklet and has its own PDF download.
- Install on phone: the player page carries a home-screen icon, a name and the full-screen flag, and Practice settings has "Add to your home screen" with the steps for the phone in hand. (Working with no signal needs one file uploaded to the website; not done yet.)
- (Test copy only, not offered to students yet) four more band styles waiting for Alex's ear: Slow Swing, Samba, Afro-Cuban, Shuffle Blues.
- Learn mode on piano pages, one hand at a time: tap Learn, choose Right hand or Left hand, and it follows that staff. A hand with a few chords is fine (any note of the chord counts); a hand that is all chords is not offered.

### Changed
- Metronome: the "Play it: with the music / metronome only" choice is now "Band: with the band / metronome only", and it is hidden on pages that have no band (pieces and exercises), where it did nothing.

### Fixed

### Prevented

## v1.1 · 2026-11-20

### Added
- Band styles: a picker beside the instrument's name (and in Practice settings) changes the band while it plays. Five styles to start: Medium Swing, Two-Feel, Up-Tempo Swing, Bossa Nova, Straight Ballad. The choice is remembered per tune.
- "Apply changes": while the band is playing, a new number of repeats, a new key or a new instrument reading waits (the choice is outlined) until "Apply changes" above the Play button is tapped. Stopping applies it. Tempo, style, the mix and the metronome stay instant.

### Fixed
- During a page turn the cloud could show as a plain blue shape, or the notes turned blue with no cloud. The copy of the next page no longer carries a cloud or a second copy of its blur.
- "How many times through" is now "Number of repeats".

### Prevented

## v1.0.2 · 2026-11-20

### Added
- Piano pages: the left hand has its own blue cloud during playback, so each hand shows where it is. Single-line instruments keep one cloud.

### Fixed
- During playback the bar no longer has a second, larger blue wash behind the note's cloud (it showed most during a page turn). A bar with nothing written in it still gets the faint wash, so the place is never lost.

## v1.0.1 · 2026-11-20

### Added
- Under the title, an instrument icon and name (piano, saxophone, clarinet or flute) replace the line of small text, so a student sees at once they have the right edition.

### Fixed

### Prevented

## v1.0 · 2026-11-20

Baseline: the first numbered version. Everything built up to 20 November 2026.

### Added
- Play-along player: band, click and drone styles, real notation, page turns, tempo wheel, key and instrument switch.
- Tuner with a microphone check. Learn mode: listens, marks each right note, names a wrong one, shows the fingering (saxophone).
- The blue cloud follows playback on every tune with notation.
- Booklet contents with search by number or name. The newest PDF of every booklet downloads from the player.
- Saxophone Beginner Booklet edition 4 (alto, tenor), Saxophone Welcome Booklet (alto, tenor), Graded Repertoire Level 1.
- Analytics events for practice, the tuner, Learn mode, fingering, PDF downloads and search.

### Prevented
- Desktop layout clipping reached students once (17 November): since then every tune is opened at four screen sizes before a release.
- Booklet PDFs growing the repository's history: they now live on a branch that keeps no history.
- A booklet code written in the public repository: codes are kept out, and `tools/guard.py` now refuses a push that contains one.
