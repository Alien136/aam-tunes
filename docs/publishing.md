# Publishing tunes and books

How music gets into the player. Every tune is one JSON file in `tunes/` in the format `aam-tune/1`, and `index.json` lists the books and what is in them. Adding music never means changing the app.

## Rules for every tune

- **Rights.** Public-domain music or our own. Public domain means published in the United States in 1930 or earlier, and a composer who died before 1956.
- **Sources.** Each public-domain tune is checked note for note against a source, and the source is recorded with it. Nothing is written from memory.
- **Addresses last.** Printed books carry QR codes, so a tune's slug, a book's id and a book's code never change and are never reused. A renamed tune keeps its old slug.
- **Codes stay out.** A book opens with a code. The repository holds only the code's fingerprint.
- **No PDFs on `main`.** The books' PDFs are kept encrypted on the `pdf` branch by `tools/publish_pdf.py`.

## Which tool makes what

| Tool | Makes |
|---|---|
| `tools/gen_study.py`, `tools/publish_tune.py` | Chord and scale studies, and their tunes |
| `tools/build_beginner.py`, `tools/beginner2.py` | The beginner books |
| `tools/build_book.py`, `tools/book_player.py` | The technique books |
| `tools/make_repertoire.py`, `tools/make_repertoire_pdf.py` | The graded classical books |
| `tools/publish_etudes.py` | The Blues Études |
| `tools/publish_exercise.py` | Any other booklet with chapters |
| `tools/publish_pdf.py` | The PDF a book's owner can download in the player |

The header of each tool describes its input.

## Étude volumes

The volume's music data (`etude_data.py`) is kept with the book, not here.

```bash
python3 tools/publish_etudes.py <etude_data.py> . --check               # builds everything in memory, writes nothing
python3 tools/publish_etudes.py <etude_data.py> . --links               # the address behind each page's QR code
python3 tools/publish_etudes.py <etude_data.py> . --codes codes.json    # publishes
```

1. `--check` has to pass first. It finds bars that don't add up and notes outside the instrument.
2. `--codes` writes one tune per étude and edition (`be2-4-tenor` is Volume 2, Étude 4, tenor), one library entry per edition, and one per free sample. Each edition has its own code. `codes.json` is never committed.
3. Then run `node tools/check_release.js --only be<volume>-`, `node tools/check_features.js --only etudes` and `python3 tools/guard.py`.

Grace notes, falls and trills are printed in the book only. The player shows and listens for the main notes.

A new kind of book gets its own small publisher, modeled on `publish_exercise.py`. There is one tune format.
