FROM python:3.12.10-slim-bookworm
WORKDIR /app/worker
ENV PYTHONPATH=/app OMP_NUM_THREADS=1
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libglib2.0-0 libsndfile1 && rm -rf /var/lib/apt/lists/*
COPY worker/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY worker/ /app/worker/
COPY shared/ /app/shared/
RUN python worker.py download-files
CMD ["python", "worker.py", "start"]
