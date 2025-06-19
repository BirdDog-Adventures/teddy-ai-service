# Deployment Guide

This document describes the deployment process for the BirdDog API Gateway across different environments.

## Environments

The API Gateway has the following deployment environments:

1. **Development**: For active development and internal testing
2. **Staging**: For QA, integration testing, and pre-production validation
3. **Production**: Live environment serving customer traffic

## Prerequisites

- Google Cloud Platform account with appropriate permissions
- kubectl configured to access the GKE clusters
- Docker Hub or Google Container Registry access
- Proper environment-specific configuration and secrets

## Deployment Process

### Building the Docker Image

```bash
# Build the image
docker build -t birddog/api-gateway:latest .

# Tag the image with the specific version
docker tag birddog/api-gateway:latest birddog/api-gateway:v1.0.0

# Push to container registry
docker push birddog/api-gateway:v1.0.0
```

### Kubernetes Deployment

Each environment has its own Kubernetes manifests in the `/kubernetes/{environment}` directory.

```bash
# Apply the manifests for the desired environment
kubectl apply -f kubernetes/development/

# Verify the deployment
kubectl get pods -n birddog-gateway
kubectl get services -n birddog-gateway
```

### Environment-Specific Configuration

Each environment uses different configuration values stored in ConfigMaps and Secrets:

```bash
# Create or update environment-specific ConfigMap
kubectl apply -f kubernetes/{environment}/configmap.yaml

# Create or update secrets (or use a secrets management solution)
kubectl apply -f kubernetes/{environment}/secrets.yaml
```

## Continuous Deployment

The API Gateway uses a CI/CD pipeline with the following stages:

1. **Build**: Compile TypeScript, run linting and tests
2. **Package**: Build and tag Docker image
3. **Deploy to Development**: Automatic deployment on successful main branch builds
4. **Integration Tests**: Run tests against development environment
5. **Deploy to Staging**: Manual approval trigger
6. **Production Deployment**: Manual approval trigger

## Rollback Procedure

In case of deployment issues, use the following rollback procedure:

```bash
# Rollback to the previous version
kubectl rollout undo deployment/api-gateway -n birddog-gateway

# Verify the rollback
kubectl rollout status deployment/api-gateway -n birddog-gateway
```

## Deployment Verification

After deployment, verify the following:

1. **Health Check**: Ensure `/health` endpoint returns 200 OK
2. **Detailed Health**: Check `/health/detailed` for all components status
3. **Metrics**: Verify metrics are being collected at `/metrics`
4. **Logs**: Check logs for any errors or warnings
5. **Traffic**: Monitor initial traffic patterns

## Canary Deployments

For production deployments, we use a canary deployment strategy:

1. Deploy the new version to a small percentage of traffic (10%)
2. Monitor for errors, performance issues, and business metrics
3. Gradually increase traffic to the new version
4. Complete the rollout or rollback based on monitoring results

### Canary Commands

```bash
# Deploy the canary version
kubectl apply -f kubernetes/production/canary/

# Adjust traffic split (example with Istio)
kubectl apply -f kubernetes/production/virtual-service-split.yaml

# Complete the rollout
kubectl apply -f kubernetes/production/full-rollout.yaml
```

## Blue/Green Deployments

For major releases, we may use a blue/green deployment strategy:

1. Deploy the new version alongside the existing version
2. Run validation tests against the new version
3. Switch traffic from old to new version
4. Keep the old version running for quick rollback capability

### Blue/Green Commands

```bash
# Deploy the new "green" version
kubectl apply -f kubernetes/production/green/

# Switch traffic to green version
kubectl apply -f kubernetes/production/service-green.yaml

# Remove old "blue" version after confirming stability
kubectl delete -f kubernetes/production/blue/
```

## Monitoring Deployments

During and after deployment, monitor:

1. **Error Rates**: Watch for increased error rates
2. **Latency**: Check for latency spikes
3. **Resource Usage**: Monitor CPU, memory, and network usage
4. **Business Metrics**: Track key business metrics for unexpected changes