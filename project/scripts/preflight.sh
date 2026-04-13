#!/bin/bash
set -e

echo "========================================="
echo "Bank Latency Platform - Preflight Check"
echo "========================================="
echo ""

ERRORS=0

check_command() {
    if command -v "$1" &> /dev/null; then
        echo "✓ $1 is installed"
        if [ -n "$2" ]; then
            echo "  Version: $($2)"
        fi
    else
        echo "✗ $1 is NOT installed"
        ((ERRORS++))
    fi
}

echo "Checking required tools..."
echo ""

check_command docker "docker --version"
check_command docker-compose "docker-compose --version"
check_command python3 "python3 --version"
check_command terraform "terraform version | head -1"
check_command ansible "ansible --version | head -1"
check_command git "git --version"
check_command jq "jq --version"
check_command curl "curl --version | head -1"

echo ""
echo "Checking Docker daemon..."
if docker info > /dev/null 2>&1; then
    echo "✓ Docker daemon is running"
else
    echo "✗ Docker daemon is NOT running"
    echo "  Please start Docker and try again"
    ((ERRORS++))
fi

echo ""
echo "Checking directory structure..."
REQUIRED_DIRS=(
    "terraform"
    "ansible"
    "airflow/dags"
    "airflow/plugins"
    "docker/latency-agent"
    "docker/metrics-api"
    "network/cisco_ios/templates"
    "scripts"
    "artifacts"
)

for dir in "${REQUIRED_DIRS[@]}"; do
    if [ -d "$dir" ]; then
        echo "✓ $dir exists"
    else
        echo "✗ $dir does NOT exist"
        ((ERRORS++))
    fi
done

echo ""
echo "Checking required files..."
REQUIRED_FILES=(
    "docker-compose.yml"
    "terraform/main.tf"
    "ansible/deploy.yml"
    "airflow/dags/latency_pipeline.py"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✓ $file exists"
    else
        echo "✗ $file does NOT exist"
        ((ERRORS++))
    fi
done

echo ""
echo "Checking disk space..."
AVAILABLE_SPACE=$(df -h . | awk 'NR==2 {print $4}')
echo "  Available space: $AVAILABLE_SPACE"

echo ""
echo "Checking network connectivity..."
if curl -s --max-time 5 https://www.google.com > /dev/null; then
    echo "✓ Internet connectivity OK"
else
    echo "✗ Internet connectivity FAILED"
    echo "  Some features may not work without internet"
fi

echo ""
echo "========================================="
if [ $ERRORS -eq 0 ]; then
    echo "✓ Preflight check PASSED"
    echo "  You can proceed with: ./scripts/local_up.sh"
    echo "========================================="
    exit 0
else
    echo "✗ Preflight check FAILED"
    echo "  Found $ERRORS error(s)"
    echo "  Please fix the issues above and try again"
    echo "========================================="
    exit 1
fi
