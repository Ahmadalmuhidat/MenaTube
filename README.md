# MenaTube

> A video sharing and streaming platform built for creators and audiences across the **MENA** region.

MenaTube is an open-source, full-stack video platform built with React, Node.js/TypeScript, PostgreSQL, Redis, Elasticsearch, RabbitMQ, Google Cloud Storage, and a Python FFmpeg transcoding worker.

---

## Why MenaTube?

Every region has stories that deserve to be heard, but the platforms we use to share them are not always designed with every community in mind. Many creators in MENA face challenges when publishing content about local issues, cultural topics, or sensitive events, and decisions about visibility and moderation are made far from the communities affected.

MenaTube started from a simple question: **what if MENA had its own video platform, built around its communities, voices, and values?**

The goal is not to replace global platforms, but to offer an alternative that reflects the region's languages, culture, and perspectives, while meeting modern expectations for usability, performance, and scalability. It is also a step toward showing that the region can be a creator of technology, not only a consumer of it.

### Principles

- **Creator-first:** simple publishing and tools that let creators focus on their content and community.
- **Regional identity:** Arabic language support, regional content preferences, and visibility for local creators.
- **Discovery:** categories, search, personalized recommendations, and trending feeds that connect viewers with relevant content.
- **Trust and responsibility:** a balance between freedom of expression and a safe, respectful, transparent community.

---

## Prerequisites

- **Docker & Docker Compose** (recommended for running the full stack)
- Or for manual local development:
  - **Node.js** 20+
  - **Python** 3.11+ & **FFmpeg**
  - **PostgreSQL**, **Redis**, **RabbitMQ**, and **Elasticsearch 8**
  - A **Clerk** account (for authentication keys)
  - A **Google Cloud Storage** bucket + service account JSON key

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/MenaTube.git
cd MenaTube
```

### 2. Configure environment variables

Copy the example environment files and fill in your credentials:

```bash
cp Backend/env.example Backend/.env
cp Frontend/env.example Frontend/.env
cp Queues/env.example Queues/.env
```

Place your Google Cloud service account JSON key at:

- `Backend/src/secrets/google-cloud.json`
- `Queues/app/secrets/google-cloud.json`

> **Tip (GCS CORS):** Ensure your Google Cloud Storage buckets allow `GET`, `PUT`, and `HEAD` requests from your frontend origin and expose `Accept-Ranges`, `Content-Range`, and `Content-Length` headers so browser uploads and video seeking work properly.

### 3. Run with Docker Compose (Recommended)

Using the included `Makefile`:

```bash
make dev-up       # Build and start all services (Frontend, Backend, Queue, Redis, RabbitMQ, Elasticsearch)
make dev-logs     # Follow container logs
make dev-status   # Check running services
make dev-down     # Stop all services
```

Once running:

| Service | URL |
| :--- | :--- |
| **Frontend** | `http://localhost:3000` |
| **Backend API** | `http://localhost:8000` |
| **RabbitMQ Management UI** | `http://localhost:15672` |
| **Elasticsearch** | `http://localhost:9200` |

### 4. Manual Local Setup (Without Docker for App Services)

1. **Backend**
   ```bash
   cd Backend
   npm install
   npx prisma migrate dev
   npm run dev
   ```
2. **Frontend**
   ```bash
   cd Frontend
   npm install
   npm run dev
   ```
3. **Transcoding Worker (`Queues`)**
   ```bash
   cd Queues
   pip install pika google-cloud-storage psycopg2-binary
   python main.py
   ```

---

## Future Features

### Discovery & Engagement
- [ ] **Time-Decay Recommendations**: Surface fresh content alongside trending videos.
- [ ] **Collaborative Filtering**: *"Users who watched this also watched..."* recommendations.
- [ ] **Notifications Center**: In-app and push notifications for new uploads, mentions, and channel updates.
- [ ] **Shorts Feed**: Dedicated vertical short-form video feed.

### Media & Scalability
- [ ] **HLS / DASH Streaming**: Adaptive bitrate streaming replacing raw MP4 delivery.
- [ ] **AI Video Transcription**: Automatic captioning using Whisper/OpenAI.
- [ ] **CDN Integration**: Cloudflare / CloudFront delivery for global media caching.
- [ ] **Feed Virtualization**: Virtualized rendering for very large video feeds.

### Trust, Safety & Operations
- [ ] **Content Moderation**: Automated NSFW detection and user flagging/reporting workflow.
- [ ] **Automated Testing & CI/CD**: GitHub Actions for unit/E2E tests and automated deployments.

### Creator Ecosystem & Monetization
- [ ] **Creator Studio Pro**: Advanced analytics (audience retention, CTR, demographics).
- [ ] **Ads Integration**: VAST/VMAP pre/mid/post-roll ad support.
- [ ] **Copyright Management**: Automated hash-matching and copyright strike workflow.

---

## Contributing

Contributions are welcome! To contribute:

1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep changes focused and run typechecks/builds before opening a PR (`npx tsc --noEmit && npm run build` in `Frontend`, `npm run build` in `Backend`).
3. Open a Pull Request describing what changed and why.

---

## License

This project is open source under the **ISC License** (see [`Backend/package.json`](Backend/package.json)).

---

## Author

Created by **Ahmad Almuhidat**. Learn more about the project at [ahmadalmuhidat.com/projects/menatube](https://ahmadalmuhidat.com/projects/menatube).