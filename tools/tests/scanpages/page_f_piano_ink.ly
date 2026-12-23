\version "2.24.0"
% Our own eight bars for both hands (24 Dec 2026): slurs, dynamics and dots on a piano page. Nobody's piece.
\paper { indent = 0 tagline = ##f top-margin = 14 left-margin = 14 right-margin = 14 }
\header { title = "Evening Walk" composer = "Test page" }
#(set-global-staff-size 20)
\score { \new PianoStaff <<
  \new Staff = "u" { \clef treble \key g \major \time 4/4
    d''4\p( b' g' b' | c''2 a' ) | b'4( d'' g'' fis'' | e''2) d'' |
    e''4\f-. d''-. c''-. b'-. | <g' b'>2( <fis' a'>) | g'4\mp( a' b' c'' | b'2 g')\fermata \bar "|." }
  \new Staff = "l" { \clef bass \key g \major
    g2( d) | c( d) | g4( b d' b | c'2) b | c'2 g | d4( e fis d) | e2( d | g,1) }
>> \layout { } }
