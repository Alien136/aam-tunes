<div align="center">

# Alex Attard Music

**Practice apps that listen, made by a saxophone teacher for the days between lessons.**

Saxophone · Clarinet · Flute · Piano

[**Open the apps**](https://alexattardmusic.com/practice-apps/) &nbsp;|&nbsp; [Try the scanner](https://alexattardmusic.com/scan/) &nbsp;|&nbsp; [Lessons](https://alexattardmusic.com/saxophone-flute-clarinet-piano-lessons/) &nbsp;|&nbsp; [About Alex](https://alexattardmusic.com/alex-attard-about/)

<img src="site/media/readme/hero.webp" width="880" alt="Four phone screens. A page of sheet music is photographed, played back, learned note by note with a fingering shown, then tested: 15 of 19 notes right.">

</div>

## What this is

Take a photo of your sheet music. The app reads it, plays it, listens while you learn it, and shows you which notes were right.

That is one of six free practice apps at [alexattardmusic.com](https://alexattardmusic.com). They run in the browser on a phone, tablet or computer, with nothing to install. Each one works on its own. Together they are the practice room for students who take lessons with Alex.

This repository holds the apps, the music they play, the service that reads the photos, and the tools that make the books and check everything before it goes live.

**Contents:** [Why it exists](#why-it-exists) · [The apps](#the-apps) · [A week with a student](#a-week-with-a-student) · [Who is behind it](#who-is-behind-it) · [How it works](#how-it-works) · [Privacy](#privacy) · [Run it yourself](#run-it-yourself) · [How changes go live](#how-changes-go-live) · [Where things stand](#where-things-stand) · [Credits](#credits-and-licenses)

## Why it exists

A child is handed a band part and has no idea how it should sound. An adult opens the case after twenty-five years and wonders if it's too late. Both can practice every day and still repeat the same mistake, because nobody is there to hear it.

A teacher fixes that for half an hour a week. These apps are for the other days. They follow four rules:

- **Hear it first.** Every tune can be played at any speed before you try it.
- **Get an answer right away.** The app says which note you played, which one was written, and shows the fingering.
- **Know what to do today.** Homework opens in the right app, at the right bars and speed.
- **Keep the music on the page.** Real notation, in the key your instrument reads.

## The apps

<table>
  <tr>
    <td width="50%" valign="top"><img src="site/media/readme/scan.gif" width="300" alt="A photographed page of music turns into notes that play."><br><b><a href="https://alexattardmusic.com/scan/">Scanner</a></b><br>Photograph a page. Hear it, slow it down, loop a bar, and correct any note it misread.</td>
    <td width="50%" valign="top"><img src="site/media/home-play-3.webp" width="300" alt="Ode to Joy in the play-along player, with the current note in blue."><br><b><a href="https://alexattardmusic.com/play/">Play-along</a></b><br>Play with a band at any speed. Learn waits for each note. Test marks your notes and your rhythm.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="site/media/home-read-3.webp" width="300" alt="A sight-reading line with every note marked right and three stars."><br><b><a href="https://alexattardmusic.com/sight/">Sight-reading</a></b><br>A line you have never seen, at your level. Play it once and see every note marked.</td>
    <td width="50%" valign="top"><img src="site/media/home-hear-3.webp" width="300" alt="An ear training question asking which of two melodies was played."><br><b><a href="https://alexattardmusic.com/ear-training/">Ear training</a></b><br>Notes, rhythms, chords and jazz sounds, from telling high from low upward.</td>
  </tr>
  <tr>
    <td width="50%" valign="top"><img src="site/media/home-know-3.webp" width="300" alt="A theory card asking which note is on the staff."><br><b><a href="https://alexattardmusic.com/theory/">Theory</a></b><br>Notes, fingerings, keys and chords in short daily rounds, with a lesson behind every answer.</td>
    <td width="50%" valign="top"><img src="site/media/home-count-3.webp" width="300" alt="A metronome with a steel dial set to 88."><br><b><a href="https://alexattardmusic.com/metronome/">Metronome</a></b><br>A dial you turn with your thumb. It remembers your songs and their speeds.</td>
  </tr>
</table>

A free [account](https://alexattardmusic.com/account/) keeps levels, stars, homework and practice days together on every device. New players can [find their level](https://alexattardmusic.com/start/) and get a first week of practice made for it.

**What works on which instrument today**

| | Sax | Flute | Clarinet | Piano |
|---|:---:|:---:|:---:|:---:|
| Theory, ear | Yes | Yes | Yes | Yes |
| Scan, play | Yes | Yes | Yes | Yes |
| Learn, test | Yes | Yes | Yes | One line |
| Sight-read | Yes | Yes | Soon | No |
| Books | Yes | Yes | No | Yes |

The library holds more than 800 tunes and exercises. Among them are the Blues Études, beginner and technique books for saxophone and flute, a graded classical series for piano, and a set of tunes free for everyone.

## A week with a student

1. **The lesson.** Online, one to one, once a week.
2. **The planner.** After it, homework arrives in the student's account. Every line has a Practice button that opens the right app at the right place.
3. **The practice.** The app plays along, listens, counts the days, and raises the speed step by step to the goal Alex set.
4. **The look back.** Before the next lesson Alex sees what was practiced, how fast and how clean. He keeps, changes or drops each line.

The apps don't replace the teacher. They mean the next lesson starts from what really happened during the week.

## Who is behind it

<img src="site/media/meet-alex-poster-4.webp" width="420" align="right" alt="Alex Attard playing the alto saxophone.">

**Alex Attard** is a saxophonist and teacher. He was born and raised in the San Francisco Bay Area, began piano at six and took up the saxophone in grade school. He holds a bachelor's and a master's degree in music from California State University, East Bay, where he specialized in jazz.

**As a teacher,** he has taught for thirteen years, privately and for programs in San Francisco. For the San Francisco Symphony's Adventures in Music he put together a show on brass band history and played it for thousands of 3rd to 5th graders. He then taught in its Music and Mentors program. His private students have completed all eight grades of ABRSM piano exams and earned top chairs in the California All-State Band.

**As a performer,** he plays saxophone in Ajavu, a Steely Dan and Chicago tribute band, and with DJs at weddings and private events. He has shared the stage with Lenny Pickett of *Saturday Night Live* and the Tommy Igoe Groove Conspiracy.

**As the maker of these apps,** he decides what gets built, tries it in his own lessons, and says when it ships. The code is written with [Claude](https://claude.com), Anthropic's AI model, which is why its name is on most commits here.

<br clear="both">

## How it works

The website is WordPress. Its pages carry only a small loader, and the apps come from the `release/` folder of this repository. An update here reaches students in about five minutes, with no change to the website.

```mermaid
flowchart LR
  S(["Student's phone"]) --> W["Website page<br/>small loader"]
  W --> R["release/<br/>live apps"]
  R --> T["tunes/ and sounds/<br/>notation, band, piano"]
  R <--> F[("Firebase<br/>accounts, homework, progress")]
  R -- "photo of a page" --> C["scan/ on Cloud Run<br/>reads the music"]
  C -- "notes as MusicXML" --> R
  A(["Alex"]) -- "homework" --> F
```

| Part | How it is built |
|---|---|
| **Apps** | Plain HTML, CSS and JavaScript. One file per app, no framework. Notation by abcjs, the band by Tone.js with recorded instruments |
| **Listening** | Pitch detection in the browser with the Web Audio API (McLeod's method). It names notes the way your instrument reads them |
| **Scanner** | Python and Flask in a container on Google Cloud Run. homr reads the notes. Claude reads chord names and markings and points out bars that look wrong |
| **Accounts** | Firebase Authentication and Firestore |
| **Books** | Python with LilyPond and ReportLab. The printed page and the tune in the player come from the same source, and a QR code joins them |
| **Checks** | Playwright opens the real apps at phone size and plays through them |

<details>
<summary><b>What is in each folder</b></summary>

<br>

| Folder | What it holds |
|---|---|
| `release/` | The live apps. Written only by the release tools |
| `player/` | Play-along and scanner screens, test copy |
| `theory/`, `ear/`, `sight/`, `metronome/` | The other practice apps, test copies and loaders |
| `account/`, `start/`, `enroll/` | My account, the level test, joining lessons |
| `scan/` | The service that reads photographed pages |
| `tunes/`, `index.json` | Every tune and the list of books |
| `repertoire/`, `scores/` | Checked sources for the classical pieces |
| `sounds/` | Piano, bass, drums and percussion, with their credits |
| `site/` | Shared styles, pictures and short films |
| `blog/` | Pictures and styles for the articles |
| `docs/` | How the apps are developed, and how tunes and books are published |
| `tools/` | Generators, release tools and checks |

</details>

<details>
<summary><b>How a tune is stored</b></summary>

<br>

One tune is one JSON file in `tunes/`, in the format `aam-tune/1`: the chord changes, the notes to play and the notation. `index.json` lists each book and its tunes. The player loads a tune only when someone opens it, so adding music means adding a file, never changing the app.

- `tools/publish_tune.py` writes a tune from a lead-sheet study.
- `tools/publish_exercise.py` writes a booklet with chapters, backing and through-the-keys practice.
- `tools/make_repertoire.py` writes the graded classical books.

</details>

## Privacy

Many of the people who use this are children, so the apps are built to know little.

- **The microphone** is on only while you practice, and the sound is measured on your own device. It isn't sent anywhere.
- **A scanned photo** goes to the scan service and to Claude so the music can be read, and the service deletes it once it has been read. The music stays on your device.
- **An account** holds an email, a first name if you give one, and practice results. You can delete it yourself.
- **Without an account,** progress stays in your browser.

The full text is in the [privacy policy](https://alexattardmusic.com/privacy-policy/).

## Run it yourself

The apps are plain files, so any web server can show them. Python and a browser are enough:

```bash
git clone --depth 1 https://github.com/Alien136/aam-tunes.git
cd aam-tunes
python3 -m http.server 8000
```

Then open one of these:

- http://localhost:8000/release/cards.html (theory)
- http://localhost:8000/release/sight.html (sight-reading)
- http://localhost:8000/release/metronome.html (metronome)

To work on the books or run the checks, prepare the machine first. You need Node.js with Playwright, and the Poppins and DejaVu fonts. The script installs most of the rest on Debian or Ubuntu and names whatever is missing:

```bash
# prepares the machine, then prints SETUP: READY
bash tools/setup.sh

# one of the checks: does a new student get the right next step?
node tools/check_levels.js --live

# must pass before any push
python3 tools/guard.py
```

The scan service has its own guide in [`scan/README.md`](scan/README.md).

## How changes go live

Every app exists twice: a **test copy** that Alex tries, and the **live copy** in `release/` that students use.

1. A change goes into the test copy.
2. The checks open the app and play through it. A scanner change also has to pass `tools/scan_gate.py`, which reads a set of test pages and compares every bar.
3. Alex tries it himself.
4. When he says "ship", the release tools write the live copy.
5. `tools/guard.py` looks at the result before the push. It stops anything that would lose a student's tune, lock a book or publish a code.

More about this is in [`docs/development.md`](docs/development.md) and [`docs/publishing.md`](docs/publishing.md). Every version is in [`CHANGELOG.md`](CHANGELOG.md).

## Where things stand

The apps are live and in use, and they change most weeks. The current player version is in [`VERSION`](VERSION).

**In testing now**

- A guide in Theory that asks what feels hard, finds the first step you're missing and builds up from there
- Renaming scanned music, and choosing which microphone to use
- Your own photo shown beside the notes while you correct a scan
- Clarinet in sight-reading

**Known limits**

- The scanner reads printed music, not handwriting, and it can misread a bar. That is why every note can be corrected.
- Learn and Test follow one note at a time, so they don't mark chords.
- A noisy room, or a video call using the same microphone, can make listening less reliable.

## Questions and problems

- **Something isn't working?** Write through the [contact page](https://alexattardmusic.com/contact/). Say which app, which phone or computer, and what you saw.
- **Want a teacher?** The [first lesson is free](https://alexattardmusic.com/contact/): 30 minutes, online.
- **Found a bug in the code?** [Open an issue](https://github.com/Alien136/aam-tunes/issues). Issues are public, so please leave out names, emails and book codes.

## Credits and licenses

**Sounds**

- Piano: [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), trimmed and converted
- Bass: Meatbass and Growlybass by Karoryfer Samples, CC0
- Drums: Virtuosity Drums by Versilian Studios and Virtuosity Musical Instruments, CC0
- Percussion: World Percussion by FreePats, CC0

Details are in [`sounds/README.md`](sounds/README.md).

**Software:** [abcjs](https://github.com/paulrosen/abcjs) and [Tone.js](https://github.com/Tonejs/Tone.js) (MIT), [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk) (Apache 2.0), [homr](https://github.com/liebharc/homr) (AGPL-3.0, installed unchanged; the source of the service around it is in [`scan/`](scan)), [LilyPond](https://lilypond.org) and [ReportLab](https://www.reportlab.com/opensource/) for the books.

**This repository** is public so the website can load it and anyone can read how it works. It has no open-source license, so the apps, books, arrangements, pictures and name remain © 2026 Alex Attard Music. The parts credited above keep their own licenses. To use something from here, please [ask](https://alexattardmusic.com/contact/).
