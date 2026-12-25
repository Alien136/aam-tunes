# The page reader for the Alex Attard Music player (see app.py). Built by Google Cloud Build, run by Cloud Run.
FROM python:3.13-slim
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
# works whether the build is started from this folder or from the top of the repository
COPY . /src
RUN d=/src; if [ -f /src/scan/app.py ]; then d=/src/scan; fi; cp "$d/app.py" "$d/requirements.txt" "$d/policies.json" /app/ && cp "$d/selftest.png" /app/ 2>/dev/null; rm -rf /src
RUN pip install --no-cache-dir -r requirements.txt
# the reader's models are downloaded into the image, so a page is not kept waiting for them
RUN homr --init
ENV PORT=8080 PYTHONUNBUFFERED=1
# one page at a time per running copy: the reader uses the whole processor
CMD exec gunicorn --bind :$PORT --workers 1 --threads 1 --timeout 600 app:app
