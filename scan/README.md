# scan: the page reader

A small web service. The player sends it a photo of one page of printed music, and it answers with MusicXML, which the player turns into a tune.

- `app.py`: the service (Flask). `POST /scan` takes a photo, `POST /lines` finds the lines and measures on a page so the player can ask which ones to read, and `GET /` is a health check. The routes for accounts and homework live here too.
- `Dockerfile`: the image that Google Cloud Build makes and Cloud Run runs.
- `requirements.txt`: the Python packages.
- `policies.json`: the studio policies a new family reads and accepts.
- `selftest.ly`, `selftest.png`: the page the service reads to test itself.

## What happens to a photo

1. [homr](https://github.com/liebharc/homr) reads the notes.
2. The same photo goes to Claude, Anthropic's AI model, which reads chord names, repeats and markings and points out measures that look wrong.
3. The answer is sent back, and the photo and the reading are deleted. The log holds counts only.

## Run it on your own machine

```bash
pip install -r scan/requirements.txt
AAM_INDEX=file://$PWD/index.json PORT=8099 python3 scan/app.py
curl -F code=<a play-along code> -F image=@page.jpg localhost:8099/scan
```

A page takes about a minute and a half on 8 processors. The lines are read by several readers at once (`AAM_LINE_READERS`, 3 unless set), and each reader needs about 1.3 GB of memory: the live service runs 8 readers with 8 processors and 12 GB. Without an API key the service still reads the notes and leaves out step 2.

## Checking a change

`python3 tools/scan_gate.py` reads a set of test pages and compares every measure with what it should be. It has to pass before a change goes in.

## License of the reading engine

homr is licensed AGPL-3.0. It is installed unchanged from PyPI and run as its own program. The source of the service around it is this folder.
