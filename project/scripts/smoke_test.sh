#!/bin/bash
set -e

echo "========================================="
echo "Running Smoke Tests"
echo "========================================="
echo ""

ERRORS=0

cd "$(dirname "$0")/.."

test_service() {
    local name="$1"
    local url="$2"
    local expected="$3"

    echo "Testing $name..."
    if curl -sf "$url" | grep -q "$expected"; then
        echo "  ✓ $name OK"
    else
        echo "  ✗ $name FAILED"
        ((ERRORS++))
    fi
}

echo "1. Testing Docker services..."
if docker-compose ps | grep -q "Up"; then
    echo "  ✓ Services are running"
else
    echo "  ✗ Services are NOT running"
    echo "    Run: ./scripts/local_up.sh"
    exit 1
fi
echo ""

echo "2. Testing Metrics API..."
test_service "Health endpoint" "http://localhost:5000/health" "healthy"
test_service "Metrics endpoint" "http://localhost:5000/metrics/latency" "metrics"
echo ""

echo "3. Testing Airflow..."
test_service "Airflow UI" "http://localhost:8080/health" "healthy"
echo ""

echo "4. Checking Terraform..."
cd terraform
if terraform validate > /dev/null 2>&1; then
    echo "  ✓ Terraform configuration valid"
else
    echo "  ✗ Terraform configuration INVALID"
    ((ERRORS++))
fi
cd ..
echo ""

echo "5. Checking Ansible..."
if ansible-playbook --syntax-check ansible/deploy.yml > /dev/null 2>&1; then
    echo "  ✓ Ansible deploy playbook syntax OK"
else
    echo "  ✗ Ansible deploy playbook syntax INVALID"
    ((ERRORS++))
fi

if ansible-playbook --syntax-check ansible/rollback.yml > /dev/null 2>&1; then
    echo "  ✓ Ansible rollback playbook syntax OK"
else
    echo "  ✗ Ansible rollback playbook syntax INVALID"
    ((ERRORS++))
fi
echo ""

echo "6. Checking Airflow DAG..."
if docker-compose exec -T airflow-webserver airflow dags list 2>/dev/null | grep -q "latency_pipeline"; then
    echo "  ✓ latency_pipeline DAG found"
else
    echo "  ✗ latency_pipeline DAG NOT found"
    ((ERRORS++))
fi
echo ""

echo "7. Checking network templates..."
TEMPLATES=(
    "network/cisco_ios/templates/ios-edge-baseline.j2"
    "network/cisco_ios/templates/ios-qos-policy.j2"
    "network/cisco_ios/templates/ios-route-policy.j2"
)

for template in "${TEMPLATES[@]}"; do
    if [ -f "$template" ]; then
        echo "  ✓ $(basename $template) exists"
    else
        echo "  ✗ $(basename $template) NOT found"
        ((ERRORS++))
    fi
done
echo ""

echo "8. Checking artifacts directory..."
if [ -d "artifacts" ]; then
    echo "  ✓ Artifacts directory exists"
    if [ -f "artifacts/latency_metrics.json" ]; then
        echo "  ✓ Latency metrics file exists"
        METRIC_COUNT=$(jq 'length' artifacts/latency_metrics.json 2>/dev/null || echo 0)
        echo "    Metrics collected: $METRIC_COUNT"
    else
        echo "  ⚠ Latency metrics not yet generated (wait a few seconds)"
    fi
else
    echo "  ✗ Artifacts directory NOT found"
    ((ERRORS++))
fi
echo ""

echo "========================================="
if [ $ERRORS -eq 0 ]; then
    echo "✓ All smoke tests PASSED"
    echo "========================================="
    exit 0
else
    echo "✗ Smoke tests FAILED"
    echo "  Found $ERRORS error(s)"
    echo "========================================="
    exit 1
fi
