#!/usr/bin/env python3
import json
import time
import random
import os
from datetime import datetime

GENERATE_INTERVAL = int(os.getenv('GENERATE_INTERVAL', '10'))
BASE_LATENCY = int(os.getenv('BASE_LATENCY', '100'))
SPIKE_PROBABILITY = float(os.getenv('SPIKE_PROBABILITY', '0.15'))
ARTIFACTS_DIR = '/app/artifacts'

REGIONS = ['REGION_A', 'REGION_B', 'REGION_C', 'REGION_D']
APPLICATIONS = ['BANK_APP_CORE', 'BANK_APP_MOBILE', 'BANK_APP_WEB', 'BANK_APP_TRADING']

def generate_latency_sample():
    region = random.choice(REGIONS)
    app = random.choice(APPLICATIONS)

    base = BASE_LATENCY + random.normalvariate(0, 20)

    if random.random() < SPIKE_PROBABILITY:
        latency = base + random.uniform(100, 300)
    else:
        latency = max(10, base + random.normalvariate(0, 30))

    return {
        'timestamp': datetime.utcnow().isoformat() + 'Z',
        'region': region,
        'application': app,
        'latency_ms': round(latency, 2),
        'endpoint': f'/api/{app.lower()}/health',
        'status_code': 200 if latency < 500 else 503
    }

def write_metrics_file(samples):
    os.makedirs(ARTIFACTS_DIR, exist_ok=True)
    filepath = f'{ARTIFACTS_DIR}/latency_metrics.json'

    try:
        with open(filepath, 'r') as f:
            existing = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        existing = []

    existing.extend(samples)

    if len(existing) > 1000:
        existing = existing[-1000:]

    with open(filepath, 'w') as f:
        json.dump(existing, f, indent=2)

    print(f"[{datetime.utcnow().isoformat()}] Generated {len(samples)} samples. Total: {len(existing)}")

def main():
    print(f"Latency Agent Starting...")
    print(f"  Interval: {GENERATE_INTERVAL}s")
    print(f"  Base Latency: {BASE_LATENCY}ms")
    print(f"  Spike Probability: {SPIKE_PROBABILITY}")
    print(f"  Artifacts Dir: {ARTIFACTS_DIR}")

    while True:
        samples = [generate_latency_sample() for _ in range(5)]
        write_metrics_file(samples)
        time.sleep(GENERATE_INTERVAL)

if __name__ == '__main__':
    main()
