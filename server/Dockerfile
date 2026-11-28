FROM python:3.12.10-slim-bookworm
WORKDIR /app
COPY server/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt
COPY server/ /app/server/
COPY shared/ /app/shared/
COPY worker/policy.py /app/worker/policy.py
COPY web/studio/src/lib/catalog.json /app/web/studio/src/lib/catalog.json
EXPOSE 8000
CMD ["python", "-m", "server.token_server"]
