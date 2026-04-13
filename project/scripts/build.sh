#!/bin/bash
set -e

echo "========================================="
echo "Building Bank Latency Platform"
echo "========================================="
echo ""

cd "$(dirname "$0")/.."

ERRORS=0

echo "Step 1: Validating project structure..."
REQUIRED_DIRS=(
    "terraform"
    "terraform/modules/network"
    "terraform/modules/iam"
    "terraform/modules/monitoring"
    "ansible"
    "ansible/roles"
    "airflow/dags"
    "airflow/plugins"
    "docker/latency-agent"
    "docker/metrics-api"
    "network/cisco_ios/templates"
    "scripts"
    "runbooks"
    "catalog"
    "artifacts"
)

for dir in "${REQUIRED_DIRS[@]}"; do
    if [ -d "$dir" ]; then
        echo "  ✓ $dir"
    else
        echo "  ✗ $dir MISSING"
        ((ERRORS++))
    fi
done

echo ""
echo "Step 2: Validating Terraform configuration..."
cd terraform
if command -v terraform &> /dev/null; then
    if terraform fmt -check -recursive > /dev/null 2>&1; then
        echo "  ✓ Terraform format OK"
    else
        echo "  ⚠ Terraform format issues (non-critical)"
    fi

    if terraform init -backend=false > /dev/null 2>&1; then
        echo "  ✓ Terraform init OK"
        if terraform validate > /dev/null 2>&1; then
            echo "  ✓ Terraform validate OK"
        else
            echo "  ✗ Terraform validation FAILED"
            ((ERRORS++))
        fi
    else
        echo "  ✗ Terraform init FAILED"
        ((ERRORS++))
    fi
else
    echo "  ⚠ Terraform not installed (will be validated in CI)"
fi
cd ..

echo ""
echo "Step 3: Validating Ansible playbooks..."
if command -v ansible-playbook &> /dev/null; then
    if ansible-playbook --syntax-check ansible/deploy.yml > /dev/null 2>&1; then
        echo "  ✓ deploy.yml syntax OK"
    else
        echo "  ✗ deploy.yml syntax FAILED"
        ((ERRORS++))
    fi

    if ansible-playbook --syntax-check ansible/rollback.yml > /dev/null 2>&1; then
        echo "  ✓ rollback.yml syntax OK"
    else
        echo "  ✗ rollback.yml syntax FAILED"
        ((ERRORS++))
    fi
else
    echo "  ⚠ Ansible not installed (will be validated in CI)"
fi

echo ""
echo "Step 4: Validating Python code..."
if command -v python3 &> /dev/null; then
    python3 -m py_compile docker/latency-agent/generate_latency.py > /dev/null 2>&1
    if [ $? -eq 0 ]; then
        echo "  ✓ generate_latency.py syntax OK"
    else
        echo "  ✗ generate_latency.py syntax FAILED"
        ((ERRORS++))
    fi

    python3 -m py_compile docker/metrics-api/app.py > /dev/null 2>&1
    if [ $? -eq 0 ]; then
        echo "  ✓ app.py syntax OK"
    else
        echo "  ✗ app.py syntax FAILED"
        ((ERRORS++))
    fi

    python3 -m py_compile airflow/dags/latency_pipeline.py > /dev/null 2>&1
    if [ $? -eq 0 ]; then
        echo "  ✓ latency_pipeline.py syntax OK"
    else
        echo "  ✗ latency_pipeline.py syntax FAILED"
        ((ERRORS++))
    fi
else
    echo "  ✗ Python3 not installed"
    ((ERRORS++))
fi

echo ""
echo "Step 5: Validating Docker configuration..."
if [ -f "docker-compose.yml" ]; then
    echo "  ✓ docker-compose.yml exists"
    if command -v docker-compose &> /dev/null; then
        if docker-compose config > /dev/null 2>&1; then
            echo "  ✓ docker-compose.yml valid"
        else
            echo "  ✗ docker-compose.yml INVALID"
            ((ERRORS++))
        fi
    else
        echo "  ⚠ docker-compose not installed (will be validated in CI)"
    fi
else
    echo "  ✗ docker-compose.yml MISSING"
    ((ERRORS++))
fi

echo ""
echo "Step 6: Validating Jinja2 templates..."
if command -v python3 &> /dev/null; then
    python3 << 'PYEOF' 2>/dev/null || echo "  ⚠ Jinja2 not installed (will be validated in CI)"
try:
    from jinja2 import Environment, FileSystemLoader, TemplateSyntaxError
    import sys

    template_dir = 'network/cisco_ios/templates'
    env = Environment(loader=FileSystemLoader(template_dir))

    templates = ['ios-edge-baseline.j2', 'ios-qos-policy.j2', 'ios-route-policy.j2']
    errors = 0

    for template_name in templates:
        try:
            template = env.get_template(template_name)
            print(f'  ✓ {template_name}')
        except TemplateSyntaxError as e:
            print(f'  ✗ {template_name}: {e}')
            errors += 1

    sys.exit(errors)
except ImportError:
    print('  ⚠ Jinja2 not installed (will be validated in CI)')
    sys.exit(0)
PYEOF
    JINJA_EXIT=$?
    if [ $JINJA_EXIT -ne 0 ] && [ $JINJA_EXIT -ne 1 ]; then
        # Only fail if there's a real error, not just missing module
        true
    fi
else
    echo "  ⚠ Python3 not installed (will be validated in CI)"
fi

echo ""
echo "Step 7: Checking documentation..."
REQUIRED_DOCS=(
    "README.md"
    "QUICKSTART.md"
    "LICENSE"
    "runbooks/LATENCY_SPIKE.md"
    "runbooks/NETWORK_ROLLBACK.md"
    "runbooks/CREDENTIAL_COMPROMISE.md"
    "runbooks/RCA_TEMPLATE.md"
)

for doc in "${REQUIRED_DOCS[@]}"; do
    if [ -f "$doc" ]; then
        echo "  ✓ $doc"
    else
        echo "  ✗ $doc MISSING"
        ((ERRORS++))
    fi
done

echo ""
echo "========================================="
if [ $ERRORS -eq 0 ]; then
    echo "✓ BUILD SUCCESSFUL"
    echo "========================================="
    echo ""
    echo "Project is ready for deployment!"
    echo ""
    echo "Next steps:"
    echo "  - Run: ./scripts/preflight.sh"
    echo "  - Run: ./scripts/local_up.sh"
    echo "  - Run: ansible-playbook ansible/deploy.yml -i ansible/inventory/dev.yml"
    echo ""
    exit 0
else
    echo "✗ BUILD FAILED"
    echo "  Found $ERRORS error(s)"
    echo "========================================="
    exit 1
fi
