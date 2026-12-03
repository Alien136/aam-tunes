# Sound set v3: sources and licences (step 1 of Roadmap row 3.6)

Written 26 Nov 2026 by the nightly builder. No sound file has been downloaded or added yet: this is the licence check that
comes first. "Opened" means the page was read on that date; "label only" means only the one-word licence label in the
SFZ Instruments index was read, and the library's own page or licence file must be opened before a single sample is used.

The player is part of a paid teaching business, so anything marked non-commercial (NC) is out. Share-alike (SA) libraries are
avoided: our trimmed MP3s are modified samples and would have to carry the same licence.

## Chosen, licence read

| For | Library | By | Licence, as the page words it | Opened | Notes |
|---|---|---|---|---|---|
| Electric bass | [Growlybass](https://sfzinstruments.github.io/basses/growlybass) | Karoryfer Samples | "CC0-1.0" | instrument page | "Squier Jazz bass." WAV, 44.1 kHz, 160 MB: `https://github.com/sfzinstruments/karoryfer.growlybass/releases/download/v1.002/Karoryfer.Growlybass.v1.002.zip`. Fingered or picked, layers and round robins: not stated on the page; read the README in the zip. |
| Percussion | [World and Rare Percussion](https://freepats.zenvoid.org/Percussion/world-and-rare-percussion.html) | FreePats (recordings by Xavimart, Gonzalo and Roberto; claves and conga from VCSL) | "Published under the terms of the Creative Commons CC0 1.0 public domain dedication." | project page | Has conga, bongos, claves, egg shaker, maracas, tambourine, hand clap, cajón, castanets, darbuka. Has NO cowbell, guiro, timbales, agogo or cabasa. WAV, 8 MB: `https://github.com/freepats/world-percussion/releases/download/2020-09-05/WorldPercussion-SFZ+WAV-20200905.7z` |

## Candidates, not settled

| For | Library | By | Licence | Opened | What is missing |
|---|---|---|---|---|---|
| Pop kit | [Naked Drums](https://sfzinstruments.github.io/drums/naked_drums) | Wilkinson Audio | "CC-BY-4.0" (credit required, like the piano) | instrument page | Yamaha Recording Custom kit, two snares, six toms, hi-hats, ride, crashes, splashes, chinas; 10 round robins, up to 5 layers; FLAC, 1.3 GB, repository `sfzinstruments/WilkinsonAudio.NakedDrums`. The exact credit wording is not on the page: read the repository's licence file. First choice for the pop kit. |
| Pop kit | [Muldjord Kit](https://sfzinstruments.github.io/drums/muldjord_kit) | DrumGizmo Team | "CC-BY-4.0" | instrument page | 347 MB, FLAC. The page lists no pieces. |
| Pop kit | Big Rusty Drums | Karoryfer Samples | CC0-1.0 | label only | 2.3 GB. "An oversized drum kit from 1980s Poland." Its own page could not be opened tonight. |
| Brushes (for Jazz Ballad) | Swirly Drums | Karoryfer Samples | CC0-1.0 | label only | 1.6 GB. "Punk/indie drums and unusual percussion played with brushes." Its own page could not be opened tonight, so whether it has a brush sweep is not known. |
| Electric piano | [Greg Sullivan E-Pianos](https://sfzinstruments.github.io/pianos/greg_sullivan_e-pianos) | Greg Sullivan | "CC-BY-3.0" (credit required) | instrument page | 21.5 MB, repository `sfzinstruments/GregSullivan.E-Pianos`. The page does not say which three instruments (Rhodes, Wurlitzer or other), the notes sampled or the layers. The only electric piano found so far whose licence allows a business to use it. |
| Cowbell and the missing Latin percussion | [Versilian Community Sample Library](https://github.com/sgossner/VCSL) | Versilian Studios LLC | README: "This collection is under a Creative Commons 0 license." | repository front page | 4 GB. The front page lists no instruments (folders Idiophones and Membranophones were not opened), so cowbell, guiro, timbales, agogo and cabasa are NOT confirmed. |
| Electric bass (spares) | Black And Blue Basses, Fashionbass, Swagbass, Pastabass | Karoryfer Samples | CC0-1.0 | label only | Only if Growlybass turns out wrong for the job. |

## Ruled out

| Library | Why |
|---|---|
| jRhodes3c (Jeff Learman) | "CC-BY-NC-SA-4.0": non-commercial. |
| jRhodes3d (Jeff Learman) | Samples "CC-BY-NC": non-commercial. |
| Rickenbacker 4001 (Project 16) | "CC-BY-NC-SA-3.0": non-commercial. |
| AVL Drumkits (Glen MacArthur) | "licensed CC-BY-SA 3.0": share-alike on modified samples. |
| Salamander Drumkit (Alexander Holm) | "CC BY-SA": share-alike on modified samples. It has a cowbell; do not take it from here. |
| Sam's Sonor | CC-BY-SA-4.0 (label). |
| SM Drums | Labelled "Public Domain" with no licence text, 2.2 GB on Google Drive: no licence to point to. |
| G1, L1 (TKDrums), Standard Bass (Unreal Instruments) | "Freemium" / "Custom": no free licence stated. |

## Done: the electric bass (27 Nov 2026)

- The Growlybass zip downloaded from the address above (167,454,256 bytes, SHA-256 `b92dca75494fa39d6e8d8b8addaabfe70c5aaa59b5f9a0f624be6de51a2374bc`).
- Its `LICENSE` file is the full text of "CC0 1.0 Universal". Its `readme.txt`: "Sample library of a Squier Jazz Bass", "All samples
  recorded direct, using both pickups and all knobs on 10", "Royalty-free for all commercial and non-commercial use", "Copyright 2014
  Karoryfer Lecolds". The readme does not say fingers or pick; it has pick-scrape samples, which were not used.
- What is in it: sustained notes in four layers (pp, p, f, ff) and four takes, staccato notes, release noises and scrapes; 14 pitches,
  about every third semitone. The files are named an octave above what sounds (`a2` is the open A string, 55 Hz) and `db2` is the E
  string tuned down to C#. The build measures every pitch and stops if one is not where the table says.
- Used: sustained notes only, layers p / f / ff, takes 1 and 2, 3.5 seconds each, mono, MP3: 84 files, 2.4 MB, in `sounds/v3/`.
- Not judged by ear: its loudness against the upright (the player adds 3 dB, a guess) and whether p / f / ff are the right three layers.

## Done: hand percussion (30 Nov 2026)

- The World Percussion pack downloaded from the address above (8,749,854 bytes, SHA-256 `71a17639bd1884e9a1698de6f801770931e848e41b99a35aa6763f5a876663b2`).
- Its `LICENSE.txt` is the full text of "CC0 1.0 Universal". Its `README.txt`: "Published under the terms of Creative Commons CC0
  public domain dedication"; bongo, egg shaker, tambourine and maracas "Recorded on January 2019 by Xavimart, Gonzalo ... and
  Roberto"; "Claves and conga: Made from samples of the Versilian Community Sample Library, a CC0 sample library". Only the
  pack's `picture.jpg` is CC BY 4.0: it is not used.
- What is in it: one-channel WAVs, every one set to full level, no loudness layers as such. Congas: open tones on three drums
  (measured 215, 164 and 137 Hz) and muted strokes, `v<n>` in the name being the strength of the hit, then the hit, then the
  microphone. Bongos: a high and a low drum (the low one in a soft and a loud set) and three muted strokes. Claves: four files, two
  pitches; the two at the lower pitch are used. Egg shaker: soft, short ("slow") and long ("fast") shakes. Tambourine: struck, and
  short jingle ticks. Also there and NOT taken: maracas, hand clap, cajón, castanets, darbuka.
- The pack's list has "Conga high" and "Conga low" the wrong way round (key 63 plays the LowConga folder). The folder names are
  right; the build measures the three drums and stops if they are not high / middle / low.
- There is no conga slap and no heel or toe stroke: a tumbao can use open and muted tones only.
- Used: 59 files, 0.5 MB, `k-<sound>-<layer>-<take>.mp3` in `sounds/v3/`, listed under `perc` in the manifest. Where the pack has
  one hit only (the hardest low conga, the muted middle conga), the second take is the same hit's second microphone.
- Not judged by ear: every level (`KGAIN`, `KMID`, `KCUT` in the player are guesses), and whether the muted conga is dry enough.

## Read, not downloaded: the pop kit's licence (3 Dec 2026)

- `LICENSE` in `sfzinstruments/WilkinsonAudio.NakedDrums` (18,657 bytes, SHA-256
  `9ba9550ad48438d0836ddab3da480b3b69ffa0aac7b7878b5a0039e7ab429411`) is the full text of "Attribution 4.0 International"
  (CC BY 4.0). Its `README.md`: "Naked Drums is a multi-mics drumkit from Wilkinson Audio", "created as SFZ format v2 ... with
  flac samples by kinwie", "This work is licensed under a Creative Commons Attribution 4.0 International License." Neither file
  asks for particular credit wording, so the credit follows the licence's Section 3(a): the maker (Wilkinson Audio; SFZ version
  by kinwie), the licence and its link, a link to the library, and that the samples were changed (trimmed, MP3).
- The kit: Yamaha Recording Custom, 22" kick, five toms, two snares (Ayotte 14" x 5", Pearl 13" x 6.5"), hi-hats, ride, two
  crashes, two splashes, two chinas. The key map lives in `Wilkinson Audio/Naked Drums/Data/keymap.txt`, the sample folder is
  `Wilkinson Audio/Naked Drums/Samples` (FLAC).
- NOT downloaded: on 3 Dec the run was refused this repository ("GitHub access to this repository is not enabled for this
  session": the folder pages and the API). The sample file names could not be listed, and no sample was fetched. The pop kit
  waits until a run can reach the repository, or until Alex puts the kit's files where the builder can read them.

## Next steps, in order

(Items 1 and 2 are done, see above. Next is item 3. The Build Desk counts the licence list as step 1, so item 3 here is its step 4.)

1. Electric bass first, alone: it is small, CC0 and settled. Download the Growlybass zip, read its README and licence file, add a
   `v3` block to `tools/build_sounds.py` on the pattern of the upright bass (every third note, three layers, two takes), write
   `sounds/v3/` with its own `manifest.json` and credits, and teach the player to load a second set only for a style that asks for
   it. `sounds/v2/` is never changed. Check that the workspace can reach the download address before anything else; if it cannot,
   say so in the Nightly log and stop.
2. Percussion from the FreePats pack (conga, bongos, claves, shaker, tambourine).
3. Open the Naked Drums repository's licence file, then the pop kit: kick, snare, closed and open hi-hat, crash, ride.
4. Electric piano: open the Greg Sullivan repository, find out what the three instruments are, then decide.
5. Cowbell, guiro, timbales: open the VCSL folders. Until they are found under CC0 or CC BY, Salsa waits or goes without them.
6. Every library with a CC BY licence gets a line in `sounds/README.md`, in the manifest's credits and in the player's credit
   at the foot of Practice settings, in the same commit that adds its first sample.
