# Deployment Guide for Auth0 Adapter Service

This guide provides detailed instructions for deploying the Auth0 Adapter Service to different environments (Development, Staging, and Production) in Google Cloud Platform (GCP).

## Environment Configuration

| Environment | Auth0 Tenant | GCP Project | API URL | K8s Namespace |
|-------------|--------------|-------------|---------|---------------|
| Development | birddog-dev.us.auth0.com | bd-dev-420020 | https://auth-dev.birddogit.com | birddog-authentication |
| Staging | birddog-staging.us.auth0.com | bd-staging-XXXXX | https://auth-stage.birddogit.com | birddog-authentication |
| Production | birddog.us.auth0.com | bd-prod-XXXXX | https://auth.birddogit.com | birddog-authentication |

## Prerequisites

- Google Cloud SDK installed and configured
- Docker installed
- kubectl installed and configured
- Access to GCP projects and GKE clusters
- Auth0 tenant credentials

## Deployment Process

### 1. Prepare Environment-Specific Configuration

Each environment requires specific configuration. This section outlines how to set up each environment.

#### Development Environment

```bash
# Set environment variables
export PROJECT_ID=bd-dev-420020
export GKE_CLUSTER=birddog-dev-cluster
export GKE_ZONE=us-central1-a
export NAMESPACE=birddog-authentication
export SERVICE_NAME=auth0-adapter
export VERSION=$(git rev-parse --short HEAD)

# Create namespace if it doesn't exist
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Create ConfigMap
kubectl create configmap auth0-adapter-config \
  --namespace=$NAMESPACE \
  --from-literal=NODE_ENV=production \
  --from-literal=PORT=8080 \
  --from-literal=LOG_LEVEL=debug \
  --from-literal=ALLOWED_ORIGINS=https://app-dev.birddogit.com \
  --from-literal=REDIS_POOL_SIZE=5 \
  --dry-run=client -o yaml | kubectl apply -f -

# Create Secrets
kubectl create secret generic auth0-adapter-secrets \
  --namespace=$NAMESPACE \
  --from-literal=AUTH0_DOMAIN=birddog-dev.us.auth0.com \
  --from-literal=AUTH0_AUDIENCE=https://auth-dev.birddogit.com \
  --from-literal=AUTH0_CLIENT_ID=your-auth0-client-id \
  --from-literal=AUTH0_CLIENT_SECRET=your-auth0-client-secret \
  --dry-run=client -o yaml | kubectl apply -f -

# Create Redis credentials secret
kubectl create secret generic redis-credentials \
  --namespace=$NAMESPACE \
  --from-literal=username=redisuser \
  --from-literal=password=secure-redis-password \
  --dry-run=client -o yaml | kubectl apply -f -

# Create a secret for the credentials file (alternative approach)
kubectl create secret generic auth-adapter-credentials \
  --namespace=$NAMESPACE \
  --from-file=development-credentials.json=/path/to/your/credentials.json \
  --dry-run=client -o yaml | kubectl apply -f -
```

#### Staging Environment

```bash
# Set environment variables
export PROJECT_ID=bd-staging-XXXXX
export GKE_CLUSTER=birddog-staging-cluster
export GKE_ZONE=us-central1-a
export NAMESPACE=birddog-authentication
export SERVICE_NAME=auth0-adapter
export VERSION=$(git rev-parse --short HEAD)

# Create namespace if it doesn't exist
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Create ConfigMap
kubectl create configmap auth0-adapter-config \
  --namespace=$NAMESPACE \
  --from-literal=NODE_ENV=production \
  --from-literal=PORT=8080 \
  --from-literal=LOG_LEVEL=info \
  --from-literal=ALLOWED_ORIGINS=https://app-stage.birddogit.com \
  --from-literal=REDIS_POOL_SIZE=8 \
  --dry-run=client -o yaml | kubectl apply -f -

# Create Secrets
kubectl create secret generic auth0-adapter-secrets \
  --namespace=$NAMESPACE \
  --from-literal=AUTH0_DOMAIN=birddog-staging.us.auth0.com \
  --from-literal=AUTH0_AUDIENCE=https://auth-stage.birddogit.com \
  --from-literal=AUTH0_CLIENT_ID=your-staging-client-id \
  --from-literal=AUTH0_CLIENT_SECRET=your-staging-client-secret \
  --dry-run=client -o yaml | kubectl apply -f -

# Create Redis credentials secret
kubectl create secret generic redis-credentials \
  --namespace=$NAMESPACE \
  --from-literal=username=redisuser \
  --from-literal=password=secure-staging-redis-password \
  --dry-run=client -o yaml | kubectl apply -f -

# Create a secret for the credentials file
kubectl create secret generic auth-adapter-credentials \
  --namespace=$NAMESPACE \
  --from-file=staging-credentials.json=/path/to/your/staging-credentials.json \
  --dry-run=client -o yaml | kubectl apply -f -
```

#### Production Environment

```bash
# Set environment variables
export PROJECT_ID=bd-prod-XXXXX
export GKE_CLUSTER=birddog-prod-cluster
export GKE_ZONE=us-central1-a
export NAMESPACE=birddog-authentication
export SERVICE_NAME=auth0-adapter
export VERSION=$(git rev-parse --short HEAD)

# Create namespace if it doesn't exist
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Create ConfigMap
kubectl create configmap auth0-adapter-config \
  --namespace=$NAMESPACE \
  --from-literal=NODE_ENV=production \
  --from-literal=PORT=8080 \
  --from-literal=LOG_LEVEL=info \
  --from-literal=ALLOWED_ORIGINS=https://app.birddogit.com \
  --from-literal=REDIS_POOL_SIZE=10 \
  --dry-run=client -o yaml | kubectl apply -f -

# Create Secrets
kubectl create secret generic auth0-adapter-secrets \
  --namespace=$NAMESPACE \
  --from-literal=AUTH0_DOMAIN=birddog.us.auth0.com \
  --from-literal=AUTH0_AUDIENCE=https://auth.birddogit.com \
  --from-literal=AUTH0_CLIENT_ID=your-production-client-id \
  --from-literal=AUTH0_CLIENT_SECRET=your-production-client-secret \
  --dry-run=client -o yaml | kubectl apply -f -

# Create Redis credentials secret with strong password
kubectl create secret generic redis-credentials \
  --namespace=$NAMESPACE \
  --from-literal=username=redisuser \
  --from-literal=password=strong-production-password-with-special-chars \
  --dry-run=client -o yaml | kubectl apply -f -

# Create a secret for the credentials file
kubectl create secret generic auth-adapter-credentials \
  --namespace=$NAMESPACE \
  --from-file=production-credentials.json=/path/to/your/production-credentials.json \
  --dry-run=client -o yaml | kubectl apply -f -

# Add REDIS_TLS config for production
kubectl patch configmap auth0-adapter-config \
  --namespace=$NAMESPACE \
  --type=merge \
  -p '{"data":{"REDIS_TLS":"true"}}'
```

### 2. Configure Kubernetes Resources

Update the Kubernetes deployment files for the target environment:

1. Edit `kubernetes/deployment.yaml`:
   - Update the `env` label to match the target environment (`dev`, `staging`, or `prod`)
   - Adjust `replicas` based on environment needs
   - Update resource requests and limits if necessary

2. Edit `kubernetes/service.yaml`:
   - Update the `env` label to match the target environment

### 3. Build and Push Docker Image

```bash
# Authenticate with Google Cloud
gcloud auth login
gcloud config set project $PROJECT_ID

# Build the Docker image
docker build -t gcr.io/$PROJECT_ID/$SERVICE_NAME:$VERSION .

# Push to Google Container Registry
docker push gcr.io/$PROJECT_ID/$SERVICE_NAME:$VERSION

# Tag as latest for the environment
docker tag gcr.io/$PROJECT_ID/$SERVICE_NAME:$VERSION gcr.io/$PROJECT_ID/$SERVICE_NAME:latest
docker push gcr.io/$PROJECT_ID/$SERVICE_NAME:latest
```

### 4. Deploy to GKE

```bash
# Set GKE context
gcloud container clusters get-credentials $GKE_CLUSTER --zone $GKE_ZONE --project $PROJECT_ID

# Apply Kubernetes configurations
kubectl apply -f kubernetes/deployment.yaml --namespace=$NAMESPACE
kubectl apply -f kubernetes/service.yaml --namespace=$NAMESPACE

# Update the deployment with the new image
kubectl set image deployment/$SERVICE_NAME $SERVICE_NAME=gcr.io/$PROJECT_ID/$SERVICE_NAME:$VERSION --namespace=$NAMESPACE

# Verify deployment
kubectl rollout status deployment/$SERVICE_NAME --namespace=$NAMESPACE
```

### 5. Verify Deployment

```bash
# Check pod status
kubectl get pods --namespace=$NAMESPACE -l app=$SERVICE_NAME

# Check service status
kubectl get service $SERVICE_NAME --namespace=$NAMESPACE

# Check logs
kubectl logs -l app=$SERVICE_NAME --namespace=$NAMESPACE
```

## Automatic Deployment with GitHub Actions

The repository includes GitHub Actions workflows that automate the deployment process:

- `.github/workflows/ci.yaml`: Runs tests and linting on pull requests and pushes to main/develop
- `.github/workflows/deploy-dev.yaml`: Deploys to Development when code is pushed to the develop branch

To deploy manually using GitHub Actions:

1. Go to the "Actions" tab in the GitHub repository
2. Select the "Deploy to Dev" workflow
3. Click "Run workflow"
4. Select the branch to deploy
5. Click "Run workflow"

## Rollback Procedure

If a deployment causes issues, follow these steps to roll back:

```bash
# Find the previous stable version
kubectl rollout history deployment/$SERVICE_NAME --namespace=$NAMESPACE

# Roll back to the previous version
kubectl rollout undo deployment/$SERVICE_NAME --namespace=$NAMESPACE

# Or roll back to a specific revision
kubectl rollout undo deployment/$SERVICE_NAME --to-revision=<revision_number> --namespace=$NAMESPACE
```

## Monitoring and Troubleshooting

- View logs in GCP Cloud Logging:
  ```bash
  gcloud logging read "resource.type=k8s_container AND resource.labels.namespace_name=$NAMESPACE AND resource.labels.container_name=$SERVICE_NAME" --limit=10
  ```

- Check pod details:
  ```bash
  kubectl describe pod -l app=$SERVICE_NAME --namespace=$NAMESPACE
  ```

- Check service endpoints:
  ```bash
  kubectl get endpoints $SERVICE_NAME --namespace=$NAMESPACE
  ```

## Security Best Practices

- Always use Secrets for sensitive configuration
- Use the credentials file approach for secure management of multiple secrets
- Configure Redis with authentication and TLS for production environments
- Store Auth0 client secrets securely in Kubernetes secrets
- Never commit .env files or secrets to the repository
- Rotate service account keys, Redis passwords, and Auth0 client secrets regularly
- Use least privilege principle for service accounts and Redis users
- Enable Cloud Audit Logs for monitoring access to resources
- Regularly update dependencies and base container images
- Verify security settings in each environment before deployment