\version "2.24.0"
% Original test melody for the scanner (no published tune): G major 4/4, 24 bars, one line, no chords. Every kind of marking a band or solo part
% prints at least once: tempo word and metronome number, dynamics, hairpins, words, slurs, ties, dots, tenuto lines, accents, marcato, wedges,
% fermata, trill, turn, mordent, breath marks, caesura, fingerings, grace notes, 8va, a slide, rehearsal letters, repeat, 1st and 2nd endings,
% a long rest with a number, measure numbers, title, subtitle, composer. Used by tools/count_marks.py (what a scan keeps); it has no truth table,
% so tools/scan_gate.py leaves it alone.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #17 }
\header { title = "Harbor Lights" subtitle = "for solo instrument" composer = "scanner test page H (original melody)" tagline = ##f }
mel = \fixed c' {
  \clef treble \key g \major \time 4/4 \tempo "Andante" 4 = 84
  \mark \markup \box "A"
  g4\mp( b d' b) | c'4-.\< d'-. e'-. fis'-. | g'2->\f d'2-- | e'4( d' c'2) \breathe | \break
  b4-1 c'-2 d'-3 g'-5 | \grace a8 b2\trill a2 | b4-^ d'-^ g'2~ | g'2.\> r4\! \bar "||" \break
  \mark \markup \box "B" \bar ".|:"
  d'4\p^\markup \italic "dolce" e' d' b | c'8( b a b) c'4-! a-! | \set Score.repeatCommands = #'((volta "1.")) b4\turn d' g'\mordent d' | a1
  \set Score.repeatCommands = #'((volta #f) (volta "2.") end-repeat) \break
  b4_\markup \italic "cresc." d' g' b' | a'1\sfz \set Score.repeatCommands = #'((volta #f)) \bar "||" |
  \mark \markup \box "C"
  \compressMMRests { R1*4 } | \break
  \ottava #1 g''4\ff-> fis''-> e''-> d''-> | \ottava #0 g'2-_ \glissando b2-_ | c'4\mf( e' d'8 c') b4 | a4^\markup \italic "rit." b c' a \breathe |
  a2\pp( fis2) | g1\fermata \bar "|."
}
\score { \new Staff { \new Voice = "m" { \mel } } \layout { #(layout-set-staff-size 21) \context { \Score \override MultiMeasureRest.expand-limit = #1 } } }
