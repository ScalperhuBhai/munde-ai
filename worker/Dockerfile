FROM python:3.12.10-slim-bookworm
WORKDIR /app/worker
ENV PYTHONPATH=/app OMP_NUM_THREADS=1
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libglib2.0-0 libsndfile1 && rm -rf /var/lib/apt/lists/*
COPY worker/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY worker/ /app/worker/
COPY shared/ /app/shared/
ARG MUNDE_ROOM_SPEECH=sarvam
RUN if [ "$MUNDE_ROOM_SPEECH" = local ]; then \
      pip install --no-cache-dir vosk==0.3.45 piper-tts==1.3.0 && \
      python prepare_room_models.py /opt/munde-ai/models/speech && python prepare_greetings.py; \
    else python worker.py download-files; fi
CMD ["python", "worker.py", "start"]
