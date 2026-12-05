FROM python:3.11-slim

# Prevents Python from writing pyc files to disc and buffering stdout/stderr
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install system dependencies including ffmpeg for video transcoding
RUN apt-get update && \
    apt-get install -y --no-install-recommends ffmpeg && \
    rm -rf /var/lib/apt/lists/*

# Install Python packages required by main.py
RUN pip install --no-cache-dir pika google-cloud-storage psycopg2-binary

# Copy source code
COPY . .

# Create non-root user for security
RUN addgroup --system appgroup && \
    adduser --system --group appuser && \
    chown -R appuser:appgroup /app

USER appuser

CMD ["python", "main.py"]
