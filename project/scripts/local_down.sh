#!/bin/bash
set -e

echo "========================================="
echo "Stopping Bank Latency Platform"
echo "========================================="
echo ""

cd "$(dirname "$0")/.."

echo "Stopping services..."
docker-compose down

echo ""
echo "========================================="
echo "✓ Platform stopped"
echo "========================================="
echo ""
echo "To preserve data, volumes were kept."
echo ""
echo "To remove volumes and clean up completely:"
echo "  docker-compose down -v"
echo ""
echo "To start again:"
echo "  ./scripts/local_up.sh"
echo ""
