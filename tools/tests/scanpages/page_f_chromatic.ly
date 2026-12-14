\version "2.24.0"
% Original test melody for the scanner (no published tune): F major 4/4, 12 bars of a bebop-style line. Sharps, flats and naturals inside
% bars, an accidental carried to a later note of the same bar (bars 2, 4, 7, 11), the next bar back in the key (3, 7, 8), B natural (1, 4, 11),
% a courtesy flat in parentheses (5), a plain repeated flat (6), a courtesy natural in parentheses (8), a natural cancelling a sharp in the
% bar (9) and a C4 an octave below a C#5 that takes no sharp (9).
\paper { #(set-paper-size "letter") indent = 0 top-margin = 14\mm left-margin = 15\mm right-margin = 15\mm ragged-last = ##f print-page-number = ##f tagline = ##f system-system-spacing.basic-distance = #17 }
\header { title = "Side Streets" composer = "scanner test page F (original melody)" tagline = ##f }
harm = \chordmode {
  f1:maj7 e2:m7.5- a2:7 d1:m7 g2:m7 c2:7 |
  f1:7 bes1:m6 a2:m7 d2:7 g1:m7 |
  c1:7 f1:7 bes1:7 f1:maj7
}
mel = {
  \clef treble \key f \major \time 4/4
  \mark \markup \box "A"
  c''8 b'8 bes'8 a'8 g'8 gis'8 a'8 c''8 | d''8 cis''8 d''8 e''8 f''8 e''8 cis''8 a'8 | d''4 c''8 a'8 f'4 c''4 | g'8 a'8 b'8 c''8 d''8 b'8 c''4 | \break
  bes'?4 a'8 aes'8 g'8 f'8 ees'8 d'8 | d''8 des''8 c''8 bes'8 aes'8 g'8 aes'!8 f'8 | a'8 c''8 d''8 fis''8 a''8 fis''8 ees''8 d''8 | g''8 f''?8 d''8 bes'8 a'4 g'4 \bar "||" \break
  \mark \markup \box "B"
  c''8 cis''8 d''8 c''8 bes'8 g'8 e'8 c'8 | ees''8 c''8 a'8 ges'8 f'4 r4 | d''8 b'8 c''8 aes'8 bes'4 aes'4 | f'1 \bar "|."
}
\score { << \new ChordNames { \set chordChanges = ##f \harm } \new Staff { \new Voice = "m" { \mel } } >> \layout { #(layout-set-staff-size 21) } }
