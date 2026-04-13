#!/bin/bash
set -e

echo "========================================="
echo "Starting Bank Latency Platform"
echo "========================================="
echo ""

cd "$(dirname "$0")/.."

echo "Step 1: Creating artifacts directory..."
mkdir -p artifacts
echo "✓ Artifacts directory ready"
echo ""

echo "Step 2: Pulling Docker images..."
docker-compose pull
echo "✓ Images pulled"
echo ""

echo "Step 3: Building custom images..."
docker-compose build
echo "✓ Images built"
echo ""

echo "Step 4: Starting services..."
docker-compose up -d
echo "✓ Services started"
echo ""

echo "Step 5: Waiting for services to be healthy..."
echo "  This may take 60-90 seconds..."
sleep 10

echo "  Checking Postgres..."
until docker-compose exec -T postgres pg_isready -U airflow > /dev/null 2>&1; do
    echo "    Waiting for Postgres..."
    sleep 3
done
echo "  ✓ Postgres is ready"

echo "  Checking Metrics API..."
for i in {1..20}; do
    if curl -s http://localhost:5000/health > /dev/null 2>&1; then
        echo "  ✓ Metrics API is ready"
        break
    fi
    if [ $i -eq 20 ]; then
        echo "  ✗ Metrics API failed to start"
        echo "  Check logs: docker-compose logs metrics-api"
        exit 1
    fi
    sleep 3
done

echo "  Checking Airflow webserver..."
for i in {1..30}; do
    if curl -s http://localhost:8080/health > /dev/null 2>&1; then
        echo "  ✓ Airflow webserver is ready"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "  ✗ Airflow webserver failed to start"
        echo "  Check logs: docker-compose logs airflow-webserver"
        exit 1
    fi
    sleep 3
done

echo ""
echo "========================================="
echo "✓ Platform started successfully!"
echo "========================================="
echo ""
echo "Services:"
echo "  Airflow UI:    http://localhost:8080"
echo "                 Username: airflow"
echo "                 Password: airflow"
echo ""
echo "  Metrics API:   http://localhost:5000"
echo "                 Health:   http://localhost:5000/health"
echo "                 Metrics:  http://localhost:5000/metrics/summary"
echo ""
echo "Next steps:"
echo "  1. Wait 2-3 minutes for latency data to accumulate"
echo "  2. Check Airflow UI to see latency_pipeline DAG"
echo "  3. Wait for change_request.json to be created (if SLA breach)"
echo "  4. Run: ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml"
echo ""
echo "To view logs:"
echo "  docker-compose logs -f"
echo ""
echo "To stop:"
echo "  ./scripts/local_down.sh"
echo ""
echo "========================================="
