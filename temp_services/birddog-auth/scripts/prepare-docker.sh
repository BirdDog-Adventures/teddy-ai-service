#!/bin/bash
set -e

# Script to prepare local node_modules for Docker build

# Check if NPM_TOKEN is set
if [ -z "$NPM_TOKEN" ]; then
  echo "ERROR: NPM_TOKEN environment variable is required."
  echo "Please set it with: export NPM_TOKEN=your_github_token"
  exit 1
fi

# Ensure we're in the project root
cd "$(dirname "$0")/.."

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules/@birddog-adventures/shared-redis" ]; then
  echo "Installing dependencies to get shared-redis package..."
  npm install
fi

# Check if shared-redis was installed
if [ ! -d "node_modules/@birddog-adventures/shared-redis" ]; then
  echo "ERROR: Failed to install @birddog-adventures/shared-redis."
  echo "Make sure your NPM_TOKEN has the necessary permissions."
  exit 1
fi

echo "Dependencies are ready for Docker build."
echo "You can now run: docker compose build"