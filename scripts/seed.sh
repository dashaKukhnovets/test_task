#!/bin/sh
set -e

BASE_URL="${SERVICE_A_URL:-http://localhost:3000/api}"
MAX_RETRIES=30

echo "Waiting for Service A..."
ready=0
for i in $(seq 1 $MAX_RETRIES); do
  if curl -sf "${BASE_URL%/api}/api/health" > /dev/null 2>&1; then
    echo "Service A is ready"
    ready=1
    break
  fi
  echo "Attempt $i/$MAX_RETRIES..."
  sleep 2
done

if [ "$ready" -ne 1 ]; then
  echo "Service A did not become healthy; seed aborted"
  exit 1
fi

echo "Fetching Rick and Morty dataset (and importing into MongoDB)..."
# Fetch endpoint now also imports into MongoDB. Retries handle transient API 429s.
FETCH_RESULT=""
for attempt in 1 2 3; do
  if FETCH_RESULT=$(curl -sf -X POST "$BASE_URL/data/fetch"); then
    echo "$FETCH_RESULT"
    echo "Seed completed"
    exit 0
  fi
  echo "Fetch/import attempt $attempt failed; waiting before retry..."
  sleep $((attempt * 15))
done

echo "Seed failed after retries"
exit 1
