import logging
from datetime import datetime

logger = logging.getLogger(__name__)

def handle_sla_miss(context):
    dag_id = context.get('dag').dag_id
    task_id = context.get('task_instance').task_id
    execution_date = context.get('execution_date')

    logger.error(
        f"SLA MISS DETECTED: "
        f"DAG={dag_id}, "
        f"Task={task_id}, "
        f"Execution={execution_date}, "
        f"Time={datetime.utcnow().isoformat()}"
    )

    print(f"⚠️  SLA MISS ALERT!")
    print(f"   DAG: {dag_id}")
    print(f"   Task: {task_id}")
    print(f"   Execution Date: {execution_date}")
    print(f"   Alert Time: {datetime.utcnow().isoformat()}")
    print(f"   Action: Escalating to on-call engineer...")
