# Terraform plan templates

## Context

Kate, a platform engineer in an online shop, maintains the rules for five Terraform repositories. After an incident with an open SSH port the team decides that no security group allows SSH from the internet. Kate opens an editor to write the rule in Rego, for the fifth time, because each repository has its own copy.

## Problem

The five copies aren't the same any more. One checks only `aws_security_group` and misses a rule in its own `aws_vpc_security_group_ingress_rule`. Another has a typo and never fails. Each decision would otherwise repeat the same deny shape for a resource the plan should not create, and every copy has to be tested.

## Before you start

The check `target` must be `terraform-plan`. Schemas are hashicorp/aws 6.x and hashicorp/azurerm 5.x.

## Solution

A check with `engine: opa` and `ref: ipso:<id>` compiles one of these templates instead of a Rego file you write. Each template reads a Terraform or OpenTofu plan and denies with an object that carries `msg` and `address`.

### 1. Kate: name the template in the decision

Kate finds `aws/sg-no-ssh-from-internet` in [the table](#templates). The decision needs one check and no Rego file:

```bash run
ipso compile
sed -n '/^checks/,/ref:/p' docs/decisions/no-ssh-from-internet.md
```

```text output
docs/decisions/no-ssh-from-internet.md: checks[0] (opa): compiled 2 artifacts
checks:
  - engine: opa
    target: terraform-plan
    ref: ipso:aws/sg-no-ssh-from-internet
```

### 2. Tom: open a port

Tom, a backend developer, adds a server to log in to and opens port 22 to `0.0.0.0/0`:

```bash run exit=1
ipso check plan plan.json
```

```text output
no-ssh-from-internet: checks[0] (block): aws_security_group.bastion: aws_security_group.bastion allows SSH from the internet
```

The command exits `1` and names the security group. Tom limits the port to the network of the office:

```bash run
ipso check plan office-plan.json
```

```text output
no-ssh-from-internet: checks[0] (block): pass
```

The other four repositories get the same decision file, and Kate deletes five Rego files.

### Templates

| id | title | resources |
| --- | --- | --- |
| `aws/ebs-encrypted` | EBS volumes are encrypted | aws_ebs_volume, aws_instance, aws_launch_template |
| `aws/ec2-imdsv2-required` | EC2 instances require IMDSv2 | aws_instance, aws_launch_template |
| `aws/kms-key-rotation` | Symmetric KMS keys rotate | aws_kms_key |
| `aws/lb-http-redirects-to-https` | HTTP listeners redirect to HTTPS | aws_lb_listener |
| `aws/rds-not-public` | RDS instances are not publicly accessible | aws_db_instance |
| `aws/rds-storage-encrypted` | RDS storage is encrypted | aws_db_instance, aws_rds_cluster |
| `aws/s3-kms-cmk` | S3 buckets use a customer-managed KMS key | aws_s3_bucket, aws_s3_bucket_server_side_encryption_configuration |
| `aws/s3-no-public-acl` | S3 bucket ACLs are not public | aws_s3_bucket, aws_s3_bucket_acl |
| `aws/s3-public-access-block` | S3 buckets block public access | aws_s3_bucket, aws_s3_bucket_public_access_block |
| `aws/sg-no-rdp-from-internet` | Security groups do not allow RDP from the internet | aws_security_group, aws_security_group_rule, aws_vpc_security_group_ingress_rule |
| `aws/sg-no-ssh-from-internet` | Security groups do not allow SSH from the internet | aws_security_group, aws_security_group_rule, aws_vpc_security_group_ingress_rule |
| `azure/aks-private-cluster` | AKS clusters use a private API server | azurerm_kubernetes_cluster |
| `azure/keyvault-purge-protection` | Key vaults enable purge protection | azurerm_key_vault |
| `azure/nsg-no-rdp-from-internet` | Network security groups do not allow RDP from the internet | azurerm_network_security_group, azurerm_network_security_rule |
| `azure/nsg-no-ssh-from-internet` | Network security groups do not allow SSH from the internet | azurerm_network_security_group, azurerm_network_security_rule |
| `azure/sql-no-public-network` | Azure SQL servers disable public network access | azurerm_mssql_server |
| `azure/storage-https-only` | Storage accounts accept HTTPS only | azurerm_storage_account |
| `azure/storage-min-tls-1-2` | Storage accounts require TLS 1.2 | azurerm_storage_account |
| `azure/storage-no-public-blob` | Storage accounts disallow public blob access | azurerm_storage_account |
| `terraform/postgres-only` | New datastores are PostgreSQL | aws_db_instance, aws_rds_cluster, aws_dynamodb_table, aws_docdb_cluster, aws_neptune_cluster, aws_redshift_cluster, aws_elasticache_cluster, aws_elasticache_replication_group, aws_memorydb_cluster, azurerm_mssql_server, azurerm_mysql_flexible_server, azurerm_cosmosdb_account, azurerm_redis_cache, azurerm_postgresql_flexible_server |

## Check the result

`ipso check plan` prints one line per violation, with the address of the resource and the message of the template, and follows the check mode. With no violation it prints `pass`.

## Limits

A template covers the resources named in its row. It does not apply the plan, and it does not cover a resource the table does not name. If you need another rule, write a Rego file and point `ref` to it.

## Next

How to run `ipso check plan` is in [Terraform plan](../docs-site/content/docs/how-to/terraform-plan.mdx). See a working plan check in the [`ipsofacto-io/examples` Terraform example](https://github.com/ipsofacto-io/examples/tree/main/terraform). Semgrep templates are [semgrep-templates.md](semgrep-templates.md).
