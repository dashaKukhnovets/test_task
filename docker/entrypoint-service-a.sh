#!/bin/sh
set -e

echo "Starting Service A..."
# SeedService inside Nest bootstraps the dataset when the collection is empty.
# Keep entrypoint simple so health checks pass while background seed runs.
exec node main.js
