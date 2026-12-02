# 🔗 LinkShrink — URL Shortener

A full-stack URL shortening application built with **Java, Spring Boot, Next.js, PostgreSQL, and Redis**. Create short, shareable URLs and track clicks through a real-time analytics dashboard.

🌐 **Live Demo:** [LinkShrink](https://url-shortener-tan-two.vercel.app)

🚀 **Backend API:** [Render](https://url-shortener-n9nu.onrender.com)

(The backend runs on a free tier and may take about a minute to wake up.)

---

## ✨ Features

- **URL Shortening:** Convert long URLs into short, shareable links.
- **Custom Short Codes:** Create personalized short URLs.
- **Fast Redirects:** Redis caching for frequently accessed links.
- **Click Tracking:** Track total clicks for every shortened URL.
- **Daily Analytics:** View click statistics by day.
- **Top Links:** Dashboard leaderboard showing the 10 most-clicked links.
- **Asynchronous Processing:** Redis Streams for background click-event processing.
- **Rate Limiting:** Per-IP limits for URL creation and redirects.
- **URL Validation:** Validate destination URLs and custom codes.
- **Monitoring:** Prometheus metrics and Grafana dashboards.
- **Automated Testing:** Unit tests, integration tests, and load testing.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Backend | Java 21, Spring Boot |
| Frontend | Next.js, TypeScript, Tailwind CSS |
| Database | PostgreSQL, Neon |
| Caching | Redis, Upstash |
| Async Processing | Redis Streams |
| Testing | JUnit 5, Mockito, Testcontainers, k6 |
| Monitoring | Micrometer, Prometheus, Grafana |
| Containerization | Docker, Docker Compose |
| CI/CD | GitHub Actions |
| Deployment | Render, Vercel |

---

## 🏗️ Architecture

```mermaid
flowchart TD
    A[User / Browser] --> B[Next.js Frontend]
    B --> C[Spring Boot REST API]
    C --> D[(PostgreSQL)]
    C --> E[(Redis Cache)]
    C --> F[Redis Streams]
    F --> G[Background Worker]
    G --> D
    C --> H[Micrometer Metrics]
    H --> I[Prometheus]
    I --> J[Grafana]
```

### Redirect Flow

1. User opens a shortened URL.
2. Backend checks Redis for the short code.
3. If not cached, PostgreSQL is queried.
4. The original URL is returned as an HTTP 302 redirect.
5. A click event is published to Redis Streams.
6. A background worker processes events and updates click analytics.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/links` | Create a shortened URL |
| GET | `/{code}` | Redirect to original URL |
| GET | `/api/links/{code}/stats` | Get total click statistics |
| GET | `/api/links/{code}/daily-stats` | Get daily click statistics |
| GET | `/api/stats/top?limit=10` | Get top clicked links |
| GET | `/actuator/health` | Application health check |
| GET | `/actuator/prometheus` | Prometheus metrics |

---

## ⚙️ Run Locally

### Prerequisites

- Java 21
- Maven
- Node.js and npm
- Docker Desktop
- PostgreSQL
- Redis

### 1. Clone the repository

```bash
git clone https://github.com/KrishitaMyneni/url-shortener.git
cd url-shortener
```

### 2. Configure environment variables

Create a `.env` file in the project root.

Configure the following variables using your own database and Redis credentials:

```env
DB_PASSWORD=your_database_password

REDIS_HOST=your_redis_host
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
```

Never commit your `.env` file.

### 3. Start the backend

```bash
docker compose up --build
```

The backend runs at:

`http://localhost:8080`

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Configure the frontend API URL for local development as:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080
```

Start the development server:

```bash
npm run dev
```

Open:

`http://localhost:3000`

---

## 🧪 Testing

### Automated Tests

The backend uses:

- JUnit 5
- Mockito
- Testcontainers

### Load Testing with k6

Load tests were executed locally using Grafana k6.

**Health Check Test**

| Metric | Result |
|---|---:|
| Virtual Users | 10 |
| Duration | 30 seconds |
| Requests | 190 |
| Failed Requests | 0% |
| Average Response Time | 631.55 ms |
| 95th Percentile | 1.11 seconds |

**Redirect Test**

| Metric | Result |
|---|---:|
| Virtual Users | 5 |
| Duration | 20 seconds |
| Requests | 60 |
| Failed Requests | 0% |
| Average Response Time | 700.66 ms |
| 95th Percentile | 1.95 seconds |

These are local test results, not production load-test measurements.

Run the redirect test:

```bash
k6 run load-test.js
```

---

## 📊 Monitoring

The application exposes metrics through Spring Boot Actuator and Micrometer.

Prometheus collects application metrics, while Grafana provides dashboards for:

- Total HTTP requests
- HTTP request rate
- Failed HTTP requests

Local Grafana dashboard:

`http://localhost:3001`

Local Prometheus:

`http://localhost:9090`

---

## 🔐 Security and Reliability

- HTTP and HTTPS URL validation.
- Custom short-code validation.
- Collision detection during random code generation.
- Redis caching with expiration.
- Per-IP rate limiting.
- Asynchronous click-event processing.
- Environment-based secret configuration.

---

## ☁️ Deployment

| Component | Hosting |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| PostgreSQL | Neon |
| Redis | Upstash |

The application is deployed using separate frontend and backend services.

---

## 👩‍💻 Author

**Krishita Myneni**

GitHub: [KrishitaMyneni](https://github.com/KrishitaMyneni)

---

⭐ If you find this project interesting, feel free to explore the repository!
