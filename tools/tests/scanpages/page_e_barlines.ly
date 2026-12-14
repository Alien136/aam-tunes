\version "2.24.0"
% Original test melody for the scanner (no published tune): G major 4/4, 24 bars. A lone end repeat back to the top (bar 4), section A ending
% in a double bar that is drawn again at the start of B's line (bar 8 / 9), a mid-line double bar before C (bar 12), a double bar at the end
% of a line followed by a start repeat at the start of the next (16 / 17), 1st and 2nd endings (21-22 / 23-24) and a final bar.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #17 }
\header { title = "Turnstile" composer = "scanner test page E (original melody)" tagline = ##f }
\defineBarLine "||-both" #'("||" "||" "||")
harm = \chordmode {
  g1:maj7 e1:m7 a1:m7 d1:7 |
  g1:maj7 c1:maj7 a2:m7 d2:7 g1:6 |
  b1:m7 e1:7 a1:m7 d1:7 c1:maj7 |
  c1:m6 b2:m7 e2:7 a2:m7 d2:7 |
  g1:maj7 e1:m7 a1:m7 d1:7 |
  b2:m7 e2:7 a2:m7 d2:7 d1:7 g1:6
}
mel = {
  \clef treble \key g \major \time 4/4
  \mark \markup \box "A"
  b'4 d''4 fis''4 d''4 | e''2 b'2 | c''4 e''4 a''4 g''4 | fis''2. r4 \bar ":|." \break
  g''4 fis''4 d''4 b'4 | c''2 e''2 | a'4 c''4 d''4 fis''4 | g''1 \bar "||-both" \break
  \mark \markup \box "B"
  d''4 fis''4 a''4 fis''4 | gis''2 e''2 | c''4 b'4 a'4 g'4 | fis'1 \bar "||"
  \mark \markup \box "C"
  e''4 g''4 e''4 c''4 | \break
  ees''2 c''2 | d''4 b'4 gis'4 e'4 | a'2. r4 \bar ".|:-||" \break
  \mark \markup \box "D"
  b'4 a'4 g'4 d'4 | e'2 g'2 | a'4 c''4 e''4 c''4 | d''1 | \break
  \set Score.repeatCommands = #'((volta "1."))
  fis''2 e''2 | d''2. r4
  \set Score.repeatCommands = #'((volta #f) (volta "2.") end-repeat)
  c''4 a'4 fis'4 d'4 | g'1 \set Score.repeatCommands = #'((volta #f)) \bar "|."
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \new Voice = "m" { \mel } } >> \layout { #(layout-set-staff-size 21) } }
