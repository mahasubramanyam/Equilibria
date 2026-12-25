# Equilibria — Terraform (Day 0 Infrastructure)

Provisions: VPC (public/private subnets + NAT), S3 buckets (Feast offline
store + model artifacts, versioned/encrypted/private + IAM pod role),
ElastiCache Redis 7 (Feast online store, TLS+at-rest encryption), EKS cluster
+ managed node group with IAM roles.

## Provision in under 10 minutes

```bash
cd terraform
terraform init
terraform fmt -recursive
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform output            # redis endpoint, bucket names, cluster name
```

Get the cluster + deploy:

```bash
aws eks update-kubeconfig --name equilibria-cluster --region us-east-1
helm upgrade --install equilibria ../k8s/helm/equilibria -n equilibria --create-namespace
```

## Teardown

```bash
helm uninstall equilibria -n equilibria
terraform destroy
```

> Costs: an idle EKS cluster + NAT gateway runs roughly $1–2/day; always
> `terraform destroy` demo stacks you are not using. Swap `aws` provider
> resources for GCP equivalents (GKE/GCS/Memorystore) using the same module
> layout if you prefer GCP.
