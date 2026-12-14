\version "2.24.0"
% Original test melody for the scanner (no published tune): G major 6/8, 12 bars. Beamed groups of three plain eighths (NOT triplets),
% dotted rhythms, and duplets (2 eighths in the time of 3, marked 2) in bars 4, 6 and 10: a triplet rule must not fire in compound time.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #17 }
\header { title = "Lantern Jig" composer = "scanner test page G (original melody)" tagline = ##f }
harm = \chordmode {
  g2. c2. d2.:7 g2. |
  e2.:m a2.:m7 d2.:7 g2. |
  c2. b4.:m7 e4.:7 a4.:m7 d4.:7 g2.
}
mel = {
  \clef treble \key g \major \time 6/8
  \mark \markup \box "A"
  d''8 b'8 g'8 d''4 b'8 | c''4. e''4. | d''8. e''16 d''8 c''8 b'8 a'8 | \tuplet 2/3 { b'8 d''8 } g''4. | \break
  g''4 fis''8 e''4 d''8 | c''8 b'8 a'8 \tuplet 2/3 { g'8 e'8 } | fis'4. a'4 c''8 | g'2. \bar "||" \break
  \mark \markup \box "B"
  e''8 d''8 c''8 b'8 c''8 d''8 | b'8 a'8 gis'8 \tuplet 2/3 { b'8 e''8 } | c''8. b'16 a'8 fis'4 a'8 | g'4. r4. \bar "|."
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \new Voice = "m" { \mel } } >> \layout { #(layout-set-staff-size 21) } }
