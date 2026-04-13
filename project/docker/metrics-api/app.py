#!/usr/bin/env python3
from flask import Flask, jsonify
from flask_cors import CORS
import json
import os
from datetime import datetime, timedelta
from collections import defaultdict

app = Flask(__name__)
CORS(app)

ARTIFACTS_DIR = '/app/artifacts'
METRICS_FILE = f'{ARTIFACTS_DIR}/latency_metrics.json'
CHANGE_REQUEST_FILE = f'{ARTIFACTS_DIR}/change_request.json'

def load_metrics():
    with open(METRICS_FILE, 'r') as f:
        return json.load(f)

def percentile(sorted_values, pct):
    if not sorted_values:
        return 0
    idx = max(0, int(len(sorted_values) * pct) - 1)
    return round(sorted_values[idx], 2)

def compute_stats(values):
    if not values:
        return {'count': 0, 'min': 0, 'max': 0, 'mean': 0, 'p50': 0, 'p95': 0, 'p99': 0}
    sv = sorted(values)
    n = len(sv)
    return {
        'count': n,
        'min': round(min(sv), 2),
        'max': round(max(sv), 2),
        'mean': round(sum(sv) / n, 2),
        'p50': percentile(sv, 0.50),
        'p95': percentile(sv, 0.95),
        'p99': percentile(sv, 0.99),
    }

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy', 'timestamp': datetime.utcnow().isoformat()})

@app.route('/metrics/latency', methods=['GET'])
def get_latency_metrics():
    try:
        metrics = load_metrics()
        return jsonify({
            'count': len(metrics),
            'metrics': metrics[-100:],
            'timestamp': datetime.utcnow().isoformat()
        })
    except FileNotFoundError:
        return jsonify({'count': 0, 'metrics': [], 'timestamp': datetime.utcnow().isoformat(), 'error': 'No metrics file found yet'}), 404
    except Exception as e:
        return jsonify({'error': str(e), 'timestamp': datetime.utcnow().isoformat()}), 500

@app.route('/metrics/summary', methods=['GET'])
def get_summary():
    try:
        metrics = load_metrics()
        if not metrics:
            return jsonify({'error': 'No metrics available'}), 404

        latencies = sorted([m['latency_ms'] for m in metrics])
        n = len(latencies)
        sla_threshold = 200
        breach_count = sum(1 for v in latencies if v > sla_threshold)
        p95_val = percentile(latencies, 0.95)

        summary = {
            'count': n,
            'min': round(min(latencies), 2),
            'max': round(max(latencies), 2),
            'mean': round(sum(latencies) / n, 2),
            'p50': percentile(latencies, 0.50),
            'p95': p95_val,
            'p99': percentile(latencies, 0.99),
            'sla_threshold': sla_threshold,
            'sla_breach_count': breach_count,
            'sla_breach_pct': round(breach_count / n * 100, 1) if n else 0,
            'sla_ok': p95_val <= sla_threshold,
            'timestamp': datetime.utcnow().isoformat()
        }
        return jsonify(summary)
    except FileNotFoundError:
        return jsonify({'error': 'No metrics file found yet'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/metrics/by-region', methods=['GET'])
def get_by_region():
    try:
        metrics = load_metrics()
        if not metrics:
            return jsonify({'regions': {}, 'timestamp': datetime.utcnow().isoformat()}), 404

        by_region = defaultdict(list)
        for m in metrics:
            by_region[m['region']].append(m['latency_ms'])

        result = {}
        for region, values in by_region.items():
            result[region] = compute_stats(values)

        return jsonify({'regions': result, 'timestamp': datetime.utcnow().isoformat()})
    except FileNotFoundError:
        return jsonify({'regions': {}, 'timestamp': datetime.utcnow().isoformat(), 'error': 'No metrics file found yet'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/metrics/by-app', methods=['GET'])
def get_by_app():
    try:
        metrics = load_metrics()
        if not metrics:
            return jsonify({'apps': {}, 'timestamp': datetime.utcnow().isoformat()}), 404

        by_app = defaultdict(list)
        for m in metrics:
            by_app[m['application']].append(m['latency_ms'])

        result = {}
        for app_name, values in by_app.items():
            result[app_name] = compute_stats(values)

        return jsonify({'apps': result, 'timestamp': datetime.utcnow().isoformat()})
    except FileNotFoundError:
        return jsonify({'apps': {}, 'timestamp': datetime.utcnow().isoformat(), 'error': 'No metrics file found yet'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/metrics/timeseries', methods=['GET'])
def get_timeseries():
    try:
        metrics = load_metrics()
        if not metrics:
            return jsonify({'buckets': [], 'timestamp': datetime.utcnow().isoformat()}), 404

        buckets = defaultdict(list)
        for m in metrics:
            try:
                ts = datetime.fromisoformat(m['timestamp'].replace('Z', '+00:00'))
                bucket_key = ts.replace(second=0, microsecond=0).strftime('%Y-%m-%dT%H:%M:00')
                buckets[bucket_key].append(m['latency_ms'])
            except Exception:
                continue

        result = []
        for ts_key in sorted(buckets.keys())[-30:]:
            sv = sorted(buckets[ts_key])
            result.append({
                'time': ts_key,
                'p50': percentile(sv, 0.50),
                'p95': percentile(sv, 0.95),
                'p99': percentile(sv, 0.99),
                'count': len(sv),
            })

        return jsonify({'buckets': result, 'timestamp': datetime.utcnow().isoformat()})
    except FileNotFoundError:
        return jsonify({'buckets': [], 'timestamp': datetime.utcnow().isoformat(), 'error': 'No metrics file found yet'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/change-requests/latest', methods=['GET'])
def get_latest_change_request():
    try:
        with open(CHANGE_REQUEST_FILE, 'r') as f:
            cr = json.load(f)
        return jsonify(cr)
    except FileNotFoundError:
        return jsonify({'error': 'No change request found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
