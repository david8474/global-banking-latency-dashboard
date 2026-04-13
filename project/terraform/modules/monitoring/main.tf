resource "aws_cloudwatch_log_group" "platform" {
  name              = "/aws/${var.project_name}/${var.environment}"
  retention_in_days = 30

  tags = merge(
    var.tags,
    {
      Name = "${var.project_name}-logs"
    }
  )
}

resource "aws_cloudwatch_metric_alarm" "latency_p95" {
  count               = var.enable_monitoring ? 1 : 0
  alarm_name          = "${var.project_name}-latency-p95-${var.environment}"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = 2
  metric_name         = "LatencyP95"
  namespace           = "BankPlatform/Latency"
  period              = 60
  statistic           = "Average"
  threshold           = var.latency_threshold_p95_ms
  alarm_description   = "Triggers when P95 latency exceeds ${var.latency_threshold_p95_ms}ms"
  treat_missing_data  = "notBreaching"

  alarm_actions = []

  tags = merge(
    var.tags,
    {
      Name     = "${var.project_name}-latency-alarm"
      Severity = "high"
    }
  )
}

resource "aws_cloudwatch_dashboard" "latency" {
  count          = var.enable_monitoring ? 1 : 0
  dashboard_name = "${var.project_name}-latency-${var.environment}"

  dashboard_body = jsonencode({
    widgets = [
      {
        type = "metric"
        properties = {
          metrics = [
            ["BankPlatform/Latency", "LatencyP50"],
            [".", "LatencyP95"],
            [".", "LatencyP99"]
          ]
          period = 60
          stat   = "Average"
          region = "us-east-1"
          title  = "Application Latency Percentiles"
        }
      }
    ]
  })
}

resource "aws_cloudwatch_log_metric_filter" "error_count" {
  name           = "${var.project_name}-error-count"
  log_group_name = aws_cloudwatch_log_group.platform.name
  pattern        = "[...] ERROR"

  metric_transformation {
    name      = "ErrorCount"
    namespace = "BankPlatform/Errors"
    value     = "1"
  }
}
