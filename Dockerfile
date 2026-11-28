FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Persistent SQLite storage: mount a volume at /data on your platform
# and point JANSARTHI_DB_PATH at it (see render.yaml / README).
ENV JANSARTHI_DB_PATH=/data/jansarthi.db
RUN mkdir -p /data

EXPOSE 8000

# A single worker avoids concurrent-writer contention on the SQLite file;
# SQLite's WAL mode (enabled in db.py) still allows concurrent reads.
# Move to Postgres + multiple workers if you outgrow single-writer scale.
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "1", "--threads", "4", "--timeout", "60", "app:create_app()"]
