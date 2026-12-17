\version "2.24.0"
% Gustav Holst (1874-1934), First Suite in E flat for Military Band, Op. 28 No. 1 (1909; published 1921: public domain).
% I. Chaconne, E flat alto saxophone part. Read from the 1921 Boosey & Co. part (IMSLP #853120) with the Alex Attard Music scanner,
% then checked bar by bar against that print, 17 Dec 2026. Our own engraving and layout.
#(set-global-staff-size 17.5)
\header {
  title = "First Suite in E♭ for Military Band"
  subtitle = "I. Chaconne"
  composer = "Gustav Holst (1874–1934)"
  poet = "E♭ Alto Saxophone"
  tagline = "Engraved by Alex Attard Music from the 1921 first edition (public domain)."
}
\paper { #(set-paper-size "letter") top-margin = 14\mm bottom-margin = 12\mm left-margin = 14\mm right-margin = 14\mm indent = 0 ragged-last-bottom = ##f system-count = 12 page-count = 1 }
\layout { \context { \Score \override BarNumber.break-visibility = ##(#f #f #f) rehearsalMarkFormatter = #format-mark-box-alphabet } }
\score {
  \new Staff { \compressMMRests { \clef treble \key c \major \time 3/4 \tempo "Allegro moderato" \override MultiMeasureRest.expand-limit = #1
  \partial 4 r4 | R2.*15 |
  r4 b'4\pp(^\markup \italic "legato" e'') | d''2 c''4 | d''2) g''4( | e''4 a' d'') | g'2 e'4 | a'2 b4 | e'4 d'2 |
  g'2.~\< | g'2 e''8\mf-\markup \italic "stacc." d''16 e'' | \mark \default d''8 a'16 d'' fis''8 d''16 fis'' d''4 | r8 b'16 d'' g''8 d''16 g'' b''4 | r8 c''16 fis'' a''8 fis''16 a'' c'''4 | r8 d''16 g'' b''8 g''16 b'' g''4 |
  r8 a'16 c'' e''8 c''16 b' a'4 | r8 b'16 e'' fis''8 fis''16 g'' a''4 | r8 b'16\< c'' d''8 c''16 d'' e''8 d''16 e'' | f''8 e''16 f'' d''8 c''16 d'' r8 g''8\f | r8 f''16 g'' a''8 f'' r8 e''8 |
  r8 g''16 g'' g''8 g'' r8 g'' | r8 e''16 fis'' g''8 e'' r8 d'' | r8 g''16 g'' g''8 g'' r8 g'' | r8 c''16 d'' e''8 c'' r8 d'' | r8 g'16 b' c''8 a' r8 f'' |
  r8 d''16\< e'' f''8 e''16 f'' g''8 f''16 g'' | a''8 g''16 a'' b''8 a''16 b'' c'''16\ff( b'' a'' g'') |
  \mark \default g''16(^\markup \italic "Brillante" f'' e'' d'' cis'' d'' f'' d'') f''( e'' d'' c''!) |
  c''16( b' a' g' fis' g' b' a') g'( f'! e' d') | d''16( c'' b' a' gis' a' c'' a') f'( fis' a' fis') | g'16( a' b' c'' d'' e'' fis'' g'' a'' b'' c''' d''' | e'''16) r16 r8 r4 r4 |
  R2.*2 | r8 g''16\ff( a'' b'' c''' d''' b'' c''' g'' e'' c'' | d''8) r8 r4 r4 | R2.*7 | \mark \default R2.*7 |
  r4 r4 c''4\p(^\markup \small "Solo" | d''2 a''4 | g''2 e''4 | c''4 d''2 | g'2) e'4( | a'2 b'4 | e''4 d''2 | g''2.~ | g''2) c''4( | b'2 e'4 | f'2) a'4( | c''4 b'2) | f''2( a''4 | e''2 d''4 |
  a'4 b'2) | e'2.~ | e'2 r4 | \mark \default R2.*6 | e'2\p f'4~ | f'4 g'2 | a'8 r8 r4 r4 | R2.*7 | \mark \default R2.*2 |
  a''4\pp( f'' g'' | f''4 d'' e'' | e''4 c'' d'' | a'4 b' g') | f'4( g' e' | d'4 e' c') |
  b8\p\<( c' d' e' f' g' | a'8 b' c'' d'' e'' f'' | g''8 a'' b'' a'' g'' f'' | e''8 f'' e'' d'' c'' d'' | c''8 b' a' b' a' g' |
  f'8 g' f' e' d' e') | d'8( b d' c') e'( cis' | e'8 d') f'( dis' f' e') | a'8( fis' a' g') c''4\ff |
  \mark \default a'2^\markup \italic "Maestoso" c''4~ | c''4 b' g''~ | g''4 g'' fis'' | d''2 d''4 | c''2 a'4 | g'4 f''2 |
  d''4( e'' f'' | g''4 a'' b'') | c''2.^\markup \italic "rit. al Fine" | d''2. | e''2. | f''2. | c''2.~ | c''2 c''4->~ | c''2 c''4->~ | c''2.~ | c''4 b''2 | c'''2.\fermata \bar "|."
  } }
  \layout { }
  \midi { \tempo 4 = 100 }
}
