\version "2.24.0"
% Original test melody for the scanner (no published tune): F major, 24 bars, A with start repeat and 1st/2nd endings, B section.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #17 }
\header { title = "Harbour Steps" composer = "scanner test page A (original melody)" tagline = ##f }
harm = \chordmode {
  f1:maj7 g2:m7 c2:7 f1:7 bes1:maj7 |
  bes1:m6 a2:m7 d2:7 g1:m7 c1:7 |
  g2:m7 c2:7 f1:6 a1:m7.5- d1:7 |
  g1:m7 c1:7 f1:maj7 e1:7 |
  a1:m7 d1:7 g1:m7 c1:7 |
  f1 d1:7 g2:m7 c2:7 f1:6
}
mel = \fixed c' {
  \clef treble \key f \major \time 4/4
  \bar ".|:" \mark \markup \box "A"
  a4 c'4 e'4 c'4 |
  \override Staff.Clef.break-visibility = ##(#f #f #f) \override Staff.KeySignature.break-visibility = ##(#f #f #f)
  d'4 bes8 g8 e2 | f4 a4 ees'4 c'4 | d'2. r4 | \break
  des'4 bes4 g4 f4 | c'4 a4 fis4 d4 |
  \set Score.repeatCommands = #'((volta "1."))
  bes4 g4 d4 e4 | g2. r4
  \set Score.repeatCommands = #'((volta #f) (volta "2.") end-repeat) \break
  bes4 g4 e4 c4 | f1 \set Score.repeatCommands = #'((volta #f)) \bar "||"
  \mark \markup \box "B"
  ees'4 c'4 a4 g4 | fis2 a4 c'4 | \break
  d'4 b8 bes8 a4 g4 | e2 g2 | a4 c'4 f'4 e'4 | b2 e4 gis,4 | \break
  a,4 c4 e4 g4 | fis2. a4 | bes2 g4 f4 | e4 g4 bes4 c'4 | \break
  a2 f2 | fis4 a4 c'4 d'4 | bes4 a4 g4 e4 | f1 \bar "|."
}
words = \lyricmode {
  Lamps on the stair, nights by the sea, where the old boats
  come and go a -- gain, rest -- ing slow and low,
  home at last, I'll be home.
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \new Voice = "m" { \mel } } \new Lyrics \lyricsto "m" { \words } >> \layout { #(layout-set-staff-size 21) } }
