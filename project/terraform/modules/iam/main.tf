data "aws_iam_policy_document" "monitoring_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["monitoring.amazonaws.com", "cloudwatch.amazonaws.com"]
    }

    effect = "Allow"
  }
}

resource "aws_iam_role" "monitoring_service" {
  name               = "${var.project_name}-monitoring-service-${var.environment}"
  assume_role_policy = data.aws_iam_policy_document.monitoring_assume_role.json

  tags = merge(
    var.tags,
    {
      Name = "${var.project_name}-monitoring-role"
    }
  )
}

data "aws_iam_policy_document" "monitoring_permissions" {
  statement {
    sid    = "CloudWatchMetrics"
    effect = "Allow"
    actions = [
      "cloudwatch:PutMetricData",
      "cloudwatch:GetMetricData",
      "cloudwatch:GetMetricStatistics",
      "cloudwatch:ListMetrics"
    ]
    resources = ["*"]
  }

  statement {
    sid    = "CloudWatchLogs"
    effect = "Allow"
    actions = [
      "logs:CreateLogGroup",
      "logs:CreateLogStream",
      "logs:PutLogEvents",
      "logs:DescribeLogStreams"
    ]
    resources = ["arn:aws:logs:*:REPLACE_ME_ACCOUNT_ID:log-group:/aws/${var.project_name}/*"]
  }
}

resource "aws_iam_role_policy" "monitoring_permissions" {
  name   = "${var.project_name}-monitoring-permissions"
  role   = aws_iam_role.monitoring_service.id
  policy = data.aws_iam_policy_document.monitoring_permissions.json
}

data "aws_iam_policy_document" "deployment_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }

    effect = "Allow"
  }
}

resource "aws_iam_role" "deployment_automation" {
  name               = "${var.project_name}-deployment-automation-${var.environment}"
  assume_role_policy = data.aws_iam_policy_document.deployment_assume_role.json

  tags = merge(
    var.tags,
    {
      Name = "${var.project_name}-deployment-role"
    }
  )
}

data "aws_iam_policy_document" "deployment_permissions" {
  statement {
    sid    = "NetworkReadOnly"
    effect = "Allow"
    actions = [
      "ec2:Describe*",
      "vpc:Describe*"
    ]
    resources = ["*"]
  }

  statement {
    sid    = "SecretsManagerRead"
    effect = "Allow"
    actions = [
      "secretsmanager:GetSecretValue",
      "secretsmanager:DescribeSecret"
    ]
    resources = ["arn:aws:secretsmanager:*:REPLACE_ME_ACCOUNT_ID:secret:${var.project_name}/*"]
  }

  statement {
    sid    = "S3ConfigBucket"
    effect = "Allow"
    actions = [
      "s3:GetObject",
      "s3:PutObject",
      "s3:ListBucket"
    ]
    resources = [
      "arn:aws:s3:::REPLACE_ME_CONFIG_BUCKET",
      "arn:aws:s3:::REPLACE_ME_CONFIG_BUCKET/*"
    ]
  }
}

resource "aws_iam_role_policy" "deployment_permissions" {
  name   = "${var.project_name}-deployment-permissions"
  role   = aws_iam_role.deployment_automation.id
  policy = data.aws_iam_policy_document.deployment_permissions.json
}
