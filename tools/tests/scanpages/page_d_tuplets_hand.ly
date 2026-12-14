\version "2.24.0"
% HAND-STYLE VARIANT of page D (same music and truth): the triplet 3s and brackets are left off, as in a quick handwritten chart, except
% bar 4 (the real quintuplet keeps its 5) and bar 10 (triplet and eighths under one beam keep their 3). The PNG is warped and blurred by
% make_hand.py to look like a phone photo of a hand copy.
% Original test melody for the scanner (no published tune): C major 4/4, 16 bars. Triplets in every position, a real quintuplet,
% a quarter-note triplet, and straight eighth/sixteenth bars that must NOT become tuplets. Critic page for the triplet/quintuplet rule.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f #(define fonts (set-global-fonts #:roman "Comic Relief" #:sans "Comic Relief" #:factor (/ staff-height pt 20))) system-system-spacing.basic-distance = #17 }
\header { title = "Three Over Two" composer = "scanner test page D, hand-style (original melody)" tagline = ##f }
harm = \chordmode {
  c1:maj7 a1:m7 d2:m7 g2:7 c1:maj7 |
  f1:maj7 b2:m7.5- e2:7 a2:m7 d2:7 g1:7 |
  e1:m7 a1:7 d1:m7 g1:7 |
  c1:maj7 f1:maj7 d2:m7 g2:7 c1:6
}
mel = {
  \clef treble \key c \major \time 4/4 \omit TupletNumber \omit TupletBracket \override Stem.thickness = #2.2 \override Beam.beam-thickness = #0.6
  \mark \markup \box "A"
  \tuplet 3/2 { g'8 a' b' } c''4 e''2 |
  r2 \tuplet 3/2 { e''8[ d'' c''] } b'8[ a'] |
  \tuplet 3/2 { f'8 a' c'' } \tuplet 3/2 { e''8 d'' c'' } b'2 |
  \once \undo \omit TupletNumber \tuplet 5/4 { e''8 d'' c'' b' a' } g'2 | \break
  a'8 c'' e'' g'' f'' e'' d'' c'' |
  \tuplet 3/2 { d''4 c'' b' } gis'2 |
  r8 a' c'' e'' g''4 fis''8 e'' |
  g'4 b'4 d''8 f''8 a''16 g'' f''8 \bar "||" \break
  \mark \markup \box "B"
  r2 b'8 c'' \tuplet 3/2 { d''8 e'' g'' } |
  e''4 cis''4 \once \undo \omit TupletNumber \tuplet 3/2 { a'8[ b' a' } g'8 e'] |
  \tuplet 3/2 { r8 f'' e'' } d''8 c'' a'4 f'4 |
  d''4 \tuplet 3/2 { f''8 e'' d'' } b'2 | \break
  e''8 d''4 c''8 a'2 |
  c''2. \tuplet 3/2 { a'8 b' c'' } |
  d''8 e'' \tuplet 3/2 { f''8 e'' d'' } b'2 |
  c''1 \bar "|."
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \new Voice = "m" { \mel } } >> \layout { #(layout-set-staff-size 21) } }
