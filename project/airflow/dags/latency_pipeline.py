from datetime import datetime, timedelta
from airflow import DAG
from airflow.operators.python import PythonOperator
from airflow.operators.bash import BashOperator
import requests
import json
import os

default_args = {
    'owner': 'devops-team',
    'depends_on_past': False,
    'start_date': datetime(2026, 1, 1),
    'email': ['devops@bank.example.com'],
    'email_on_failure': True,
    'email_on_retry': False,
    'retries': 1,
    'retry_delay': timedelta(minutes=1),
    'sla': timedelta(minutes=5),
}

SLA_THRESHOLD_P95 = 200
METRICS_API_URL = 'http://metrics-api:5000'
ARTIFACTS_DIR = '/opt/airflow/artifacts'

def extract_metrics(**context):
    print(f"[{datetime.utcnow().isoformat()}] Extracting metrics from {METRICS_API_URL}")

    try:
        response = requests.get(f'{METRICS_API_URL}/metrics/summary', timeout=10)
        response.raise_for_status()
        summary = response.json()

        print(f"Metrics Summary: {json.dumps(summary, indent=2)}")

        context['task_instance'].xcom_push(key='metrics_summary', value=summary)

        return summary
    except Exception as e:
        print(f"Error extracting metrics: {e}")
        raise

def compute_percentiles(**context):
    summary = context['task_instance'].xcom_pull(task_ids='extract_metrics', key='metrics_summary')

    if not summary:
        raise ValueError("No metrics summary found")

    percentiles = {
        'p50': summary.get('p50', 0),
        'p95': summary.get('p95', 0),
        'p99': summary.get('p99', 0),
        'mean': summary.get('mean', 0),
        'max': summary.get('max', 0),
        'count': summary.get('count', 0),
        'timestamp': summary.get('timestamp'),
    }

    print(f"Computed Percentiles: {json.dumps(percentiles, indent=2)}")

    context['task_instance'].xcom_push(key='percentiles', value=percentiles)

    return percentiles

def detect_sla_breach(**context):
    percentiles = context['task_instance'].xcom_pull(task_ids='compute_percentiles', key='percentiles')

    if not percentiles:
        raise ValueError("No percentiles found")

    p95 = percentiles['p95']
    breach = p95 > SLA_THRESHOLD_P95

    result = {
        'breach_detected': breach,
        'p95_actual': p95,
        'p95_threshold': SLA_THRESHOLD_P95,
        'breach_severity': 'HIGH' if p95 > 250 else 'MEDIUM' if p95 > 200 else 'LOW',
        'percentiles': percentiles,
        'detection_time': datetime.utcnow().isoformat(),
    }

    print(f"SLA Breach Detection Result: {json.dumps(result, indent=2)}")

    if breach:
        print(f"⚠️  SLA BREACH DETECTED! P95={p95}ms exceeds threshold={SLA_THRESHOLD_P95}ms")
    else:
        print(f"✓ SLA OK. P95={p95}ms within threshold={SLA_THRESHOLD_P95}ms")

    context['task_instance'].xcom_push(key='sla_check_result', value=result)

    return result

def trigger_change_request(**context):
    sla_result = context['task_instance'].xcom_pull(task_ids='detect_sla_breach', key='sla_check_result')

    if not sla_result or not sla_result.get('breach_detected'):
        print("No SLA breach detected. Skipping change request.")
        return {'action': 'skipped', 'reason': 'No SLA breach'}

    change_request = {
        'request_id': f"CR-{datetime.utcnow().strftime('%Y%m%d-%H%M%S')}",
        'type': 'NETWORK_QOS_OPTIMIZATION',
        'priority': sla_result['breach_severity'],
        'reason': f"P95 latency ({sla_result['p95_actual']}ms) exceeds SLA threshold ({sla_result['p95_threshold']}ms)",
        'metrics': sla_result['percentiles'],
        'proposed_actions': [
            'Apply enhanced QoS policy to prioritize critical traffic',
            'Review route-maps for optimal path selection',
            'Enable traffic shaping on congested links',
        ],
        'approval_required': True,
        'created_at': datetime.utcnow().isoformat(),
        'created_by': 'airflow-latency-pipeline',
    }

    os.makedirs(ARTIFACTS_DIR, exist_ok=True)
    filepath = f'{ARTIFACTS_DIR}/change_request.json'

    with open(filepath, 'w') as f:
        json.dump(change_request, f, indent=2)

    print(f"✓ Change request created: {filepath}")
    print(f"Change Request: {json.dumps(change_request, indent=2)}")

    return change_request

def sla_miss_callback(context):
    from plugins.sla_callbacks import handle_sla_miss
    handle_sla_miss(context)

with DAG(
    'latency_pipeline',
    default_args=default_args,
    description='Monitor application latency and trigger remediation workflows',
    schedule_interval=timedelta(minutes=2),
    catchup=False,
    tags=['latency', 'monitoring', 'sla'],
    sla_miss_callback=sla_miss_callback,
) as dag:

    extract_task = PythonOperator(
        task_id='extract_metrics',
        python_callable=extract_metrics,
        provide_context=True,
    )

    compute_task = PythonOperator(
        task_id='compute_percentiles',
        python_callable=compute_percentiles,
        provide_context=True,
    )

    detect_task = PythonOperator(
        task_id='detect_sla_breach',
        python_callable=detect_sla_breach,
        provide_context=True,
    )

    change_request_task = PythonOperator(
        task_id='trigger_change_request',
        python_callable=trigger_change_request,
        provide_context=True,
    )

    archive_task = BashOperator(
        task_id='archive_metrics',
        bash_command=f'echo "Archiving metrics at $(date)" && mkdir -p {ARTIFACTS_DIR}/archive',
    )

    extract_task >> compute_task >> detect_task >> change_request_task >> archive_task
