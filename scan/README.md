# scan: the page reader

A small web service for the Alex Attard Music player. A student (or Alex) sends a photo of ONE page of printed music with a valid
play-along code; it answers with MusicXML, which the player's "My music" reader turns into a tune kept on that device only.

- `app.py`: the service (Flask). `POST /scan` with `image`, `code`, optional `turn` (90, 180, 270). `GET /` is a health check.
- `Dockerfile`: the image Google Cloud Build makes and Cloud Run runs.
- Nothing is stored: the photo and the reading are deleted before the answer is sent; the log holds counts only.
- Codes: any play-along code in the public index, or a scan-only phrase (`SCAN_ONLY` in `app.py`: fingerprints only, `sha256("aam:" + PHRASE)` with the phrase in capitals and letters and digits only; the setting `AAM_SCAN_HASHES` replaces the list). A scan-only phrase opens nothing in the player.
- Limits: 12 MB a photo, 40 pages a day for each code (per running copy), one page at a time per running copy.

## The reading engine and its license
The reading is done by [homr](https://github.com/liebharc/homr) 0.7.1, licensed AGPL-3.0, installed unchanged from PyPI and run as its
own program. This service's source is this folder, in a public repository, which is what that license asks of a network service.

## Run it on your own machine
```
pip install -r scan/requirements.txt
AAM_INDEX=file://$PWD/index.json PORT=8099 python3 scan/app.py
curl -F code=<a play-along code> -F image=@page.jpg localhost:8099/scan
```

## Cloud Run settings (Google project "Alex Attard Music", number 793937527349)
Region us-west1 · 2 CPU · 4 GiB · request timeout 300 s · concurrency 1 · maximum instances 2 · minimum 0 · allow unauthenticated
(the code check is in the service). Built from this repository, Dockerfile `scan/Dockerfile`, on pushes that touch `scan/**`.

## First real scan (5 Dec, 11:45 pm Pacific, Alex's phone)
Google's log: `POST /scan 200, 64 s, read a page: 58 bars, 216 notes`. The service read the page, but the phone showed "could not be
reached": a phone browser drops a request that is silent for 60 seconds. The answer is now streamed (a space every five seconds while
the page is read, then the JSON), so the connection is never silent. On Cloud Run a full page takes about a minute, not the 40 s
measured in the workshop.

## Memory
The reader's peak is about 1.7 GB on a full page (measured), so the service needs 4 GiB. With Cloud Run's default of 512 MiB the copy is
killed in the middle of a page; Google then answers without the headers a browser needs, and the player can only say the reader
"could not be reached".

## Tested (6 Dec 2026, on the workshop machine, not yet on Cloud Run)
A two-page, 52-bar single-line test part photographed in simulation (tilt, shadow, blur, 1348 px): 292 of 292 notes right in pitch
and length through this service, 42 s for the full page. A wrong code is refused. The first Cloud Build (5 Dec, evening Pacific) failed at `homr --init`: homr 0.7.1 does not install `onnxruntime` itself. It is now in `requirements.txt`, and the install was repeated in a clean Python 3.13 environment: `homr --init` finishes and a page is read.
