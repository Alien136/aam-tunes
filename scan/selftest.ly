\version "2.24.0"
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 16\mm right-margin = 16\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #16 }
\header { title = "Self-Test Lead Sheet" subtitle = "Alex Attard Music · scanner check · our own melody" tagline = ##f }
harm = \chordmode {
  a1:m7 d1:m7 g1:7 c2:maj7 c2:7 |
  f1:maj7 b1:m7.5- e1:7 a2:m7 a2:7 |
  d1:m7 g1:7 c1:maj7 e2:m7 a2:7 |
  d1:m7 g1:7 c1:6 b2:m7.5- e2:7 |
  a1:m7 d1:m7 e1:m7 a1:7 |
  d1:m7 g1:7 c1:6 c1:6 |
  e1:m7 a1:7 d2:m7 g2:7 c1:6
}
mel = \relative c'' {
  \clef treble \key c \major \time 4/4
  \mark \markup \box "A"
  e4 g8 e8 c4 a4 | f'2 d4 c8 a8 | b4 d4 f4 g8 f8 | e1 | \break
  c4 e8 g8 a4 f4 | d4. c8 b4 a4 | gis4 b4 d4 e8 d8 | c,2. cis4 | \break
  d4 f8 a8 c2 | b4 g4 f4 d4 | e2 g2 | g2. cis,4 | \break
  d8 e8 f4 a4 c4 | b2 a4 g4 | e2 c'2 | c2 r2 \bar "||" \break
  \mark \markup \box "B"
  c4 a8 g8 e4 c4 | f4 a4 c4 d4 \mark \markup { \musicglyph "scripts.coda" } | g,4 b4 d2 | g,2. gis4 | \break
  a4 c8 e8 d4 c4 | b4 g4 f4 d4 | e1 | c'2 r2 \bar "||"
  \mark \markup { \musicglyph "scripts.coda" " Coda" } \break
  g1 | g2. e4 | f8 d8 a'4 f4 d4 | b4 d4 f4 g4 | e1 \bar "|."
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \mel } >> \layout { #(layout-set-staff-size 21) } }
