# Task

Nx monorepo with an Angular frontend, NestJS BFF + logs service, Go gRPC PDF reporting, MongoDB, Redis, and Docker Compose.

## Prerequisites

- Node.js 22+
- pnpm 10+
- Docker & Docker Compose
- Go 1.24+ (only needed for local Go development)

## Quick Start (Docker)

```bash
cp .env.example .env
pnpm docker:up
# equivalent: docker compose up --build
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:4200 |
| Service A Swagger | http://localhost:3000/api/docs |
| Service B Swagger | http://localhost:3001/api/docs |
| MongoDB | localhost:27017 |
| Redis | localhost:6379 |

On first startup, Service A seeds MongoDB from the Rick and Morty API when the collection is empty.

## Local Development

```bash
pnpm install

# Infra only
docker compose up mongodb redis -d

pnpm nx serve service-a
pnpm nx serve service-b
cd apps/report-service && go run ./cmd/server
pnpm nx serve frontend   # proxies /api → localhost:3000
```

Optional manual seed (Service A must be running):

```bash
pnpm seed
# or: SERVICE_A_URL=http://localhost:3000/api pnpm ts-node scripts/seed.ts
```

## Project Structure

```
apps/
  frontend/          Angular app (core / shared / features/search + NgRx)
  service-a/         NestJS BFF: fetch, upload, search, avatar proxy
  service-b/         NestJS: event logs, PDF report REST
  report-service/    Go gRPC PDF generator with charts
libs/
  shared/            Nest config, Mongo, Redis, DTOs, interfaces, logging, utilities
docker/              Dockerfiles + nginx
proto/               gRPC protobuf definitions
scripts/             Seed helpers
```

## Frontend Features

- Typeahead search (300ms debounce, `switchMap`) with HTTP interceptor + NgRx result cache and Service A in-memory TTL
- CDK virtual scroll with infinite pagination (50 / page)
- Past queries in NgRx Entity + localStorage (prefix / token suggestions)
- Character dialog with canvas polygon annotation:
  - draw (double-click to close), move, rotate, resize, delete
  - coordinates stored normalized 0–1
  - polygons hydrated from localStorage

## Backend Features

### Service A
- `POST /api/data/fetch` — fetch characters, write JSON + XLSX, upsert Mongo
- `POST /api/data/upload` — multipart JSON/XLSX import
- `GET /api/characters/search` — text + filters, offset/limit
- `GET /api/media/rm-avatar/:file` — same-origin avatar proxy
- RedisTimeSeries metrics + Pub/Sub events via `trackActivity`
- Swagger `/api/docs`, health `/api/health`

### Service B
- Subscribes to Service A events → Mongo `logs`
- `GET /api/logs` — filter by date, action, endpoint, status
- `GET /api/reports/pdf` — REST → Go gRPC PDF with charts

### Go Report Service
- gRPC `GenerateReport(from, to)`
- RedisTimeSeries → go-chart → gofpdf

## Design Decisions

1. **Service A as BFF** — browser never hits the public API; search runs on indexed Mongo
2. **Layered caches** — debounce/switchMap, 5m HTTP GET cache, NgRx search cache, Service A Map TTL
3. **Normalized polygons** — 0–1 coords redraw cleanly under ResizeObserver
4. **Event-driven logs** — Redis Pub/Sub keeps Service A and B decoupled
5. **gRPC for PDF** — chart/PDF work stays in Go; Service B exposes REST

## Testing

```bash
pnpm nx test service-a
pnpm nx test service-b
pnpm nx test frontend
cd apps/report-service && go test ./...
```

## Environment

Copy [.env.example](.env.example) to `.env`. Do not commit `.env` — it is gitignored.

Frontend API base URLs live in `apps/frontend/src/environments/` (`environment.ts`, `environment.development.ts`, `environment.production.ts`). Dev serve uses `fileReplacements` + `proxy.conf.json` for `/api` and `/media/rm-avatar`.
