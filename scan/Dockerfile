# The page reader for the Alex Attard Music player (see app.py). Built by Google Cloud Build, run by Cloud Run.
FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
# the reader's models are downloaded into the image, so a page is not kept waiting for them
RUN homr --init
COPY app.py .
ENV PORT=8080 PYTHONUNBUFFERED=1
# one page at a time per running copy: the reader uses the whole processor
CMD exec gunicorn --bind :$PORT --workers 1 --threads 1 --timeout 300 app:app
