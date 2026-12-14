\version "2.24.0"
% Original test melody for the scanner (no published tune): a 3/4 waltz in E flat, a one-beat pickup and 16 bars, ties over bar lines, last note held two bars.
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #18 }
\header { title = "Quay Waltz" composer = "scanner test page C (original melody)" tagline = ##f }
harm = \chordmode {
  \partial 4 s4
  ees2. c2.:m7 c2.:m7 f2.:7 |
  f2.:m7 bes2.:7 ees2. ees2. |
  aes2.:maj7 aes2.:m6 g2.:7 c2.:m |
  f2.:7 bes2.:7 ees2. ees2.
}
mel = \fixed c' {
  \clef treble \key ees \major \time 3/4
  \partial 4 bes4 |
  \mark \markup \box "A"
  g'2 f'4 |
  \override Staff.Clef.break-visibility = ##(#f #f #f) \override Staff.KeySignature.break-visibility = ##(#f #f #f)
  ees'2.~ | ees'4 d'4 c'4 | a2 c'4 | \break
  aes2. | d'4 c'4 bes4 | g2.~ | g2 bes4 | \break
  \mark \markup \box "B"
  c'2 ees'4 | ces'2 aes4 | b2 d'4 | c'2.~ | \break
  c'4 a4 f4 | aes4 f4 d4 | ees2.~ | ees2. \bar "|."
}
words = \lyricmode {
  When the lamps glow in the bay, boats drift a -- long the quay
  and the moon ri -- ses o -- ver sea, tak -- ing me home to you.
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \new Voice = "m" { \mel } } \new Lyrics \lyricsto "m" { \words } >> \layout { #(layout-set-staff-size 21) } }
