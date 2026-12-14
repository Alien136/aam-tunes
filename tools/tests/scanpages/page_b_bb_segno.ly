\version "2.24.0"
% Original test melody for the scanner (no published tune): B flat major, 32 bars, segno at 9, To Coda after 20, D.S. al Coda after 28, 4-bar Coda.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 12\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #15 }
\header { title = "Lantern Street" composer = "scanner test page B (original melody)" tagline = ##f }
harm = \chordmode {
  bes1:maj7 c2:m7 f2:7 d2:m7 g2:7 c2:m7 f2:7 |
  bes1:maj7 ees1:maj7 a2:m7.5- d2:7 g1:m7 |
  c1:m7 f1:7 bes1:maj7 g1:7 |
  c1:m7 f1:7 d2:m7 g2:7 c2:m7 f2:7 |
  f1:m7 bes1:7 ees1:maj7 aes1:7 |
  d1:m7 g1:7 c1:m7 a1:7 |
  d1:m7 g1:7 c2:m7 f2:7 bes1:6 |
  c2:m7 f2:7 d2:m7 g2:7 c2:m7 f2:7 bes1:6
}
mel = \fixed c' {
  \clef treble \key bes \major \time 4/4
  \mark \markup \box "A"
  d'4 f'4 d'4 bes4 |
  \override Staff.Clef.break-visibility = ##(#f #f #f) \override Staff.KeySignature.break-visibility = ##(#f #f #f)
  c'2 a4 f4 | f'4 d'4 b4 g4 | ees'2 c'2 | \break
  bes4 d'8 f'8 d'4 bes4 | g2 bes2 | c'4 a4 fis4 d4 | g1 \bar "||" \break
  \mark \markup \column { \box "B" \musicglyph "scripts.segno" }
  ees'4 c'4 g4 ees4 | f4 a4 c'4 ees'4 | d'2 bes2 | b4 d'4 g'4 f'4 | \break
  ees'2. c'4 | a2 f2 | d'4 f'4 b4 g4 | c'2 bes4 a4 | \break
  \mark \markup \box "C"
  aes4 c'4 ees'4 f'4 | d'2 bes2 | g4 bes4 ees'4 g'4 | ges'2 ees'2
  \textEndMark \markup { "To Coda" \musicglyph "scripts.coda" } \break
  f'4 d'4 a4 f4 | b2 g2 | c'4 ees'4 g'4 ees'4 | cis2 e4 a4 \bar "||" \break
  \mark \markup \box "D"
  d2 f4 a4 | b4 a4 g4 f4 | ees4 g4 c'4 a4 | bes1 \bar "||"
  \textEndMark \markup { \italic "D.S. al Coda" } \break
  \mark \markup { \musicglyph "scripts.coda" " Coda" }
  c'4 ees'4 a4 f4 | d'4 f'4 b4 g4 | ees'2 a2 | bes1 \bar "|."
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \mel } >> \layout { #(layout-set-staff-size 21) } }
