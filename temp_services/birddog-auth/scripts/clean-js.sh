#!/bin/bash

# This script removes JavaScript files in src directory that have equivalent TypeScript files
# It helps in completing the migration to TypeScript

echo "Cleaning up JavaScript files that have TypeScript equivalents..."

# Find all .ts files and remove their .js counterparts in src
find src -name "*.ts" | while read -r tsfile; do
  # Get the corresponding .js file by replacing .ts with .js
  jsfile="${tsfile%.ts}.js"
  
  # Check if the JavaScript file exists
  if [ -f "$jsfile" ]; then
    echo "Removing $jsfile"
    rm "$jsfile"
  fi
done

# Clean JavaScript files in the config directory
find config -name "*.ts" | while read -r tsfile; do
  # Get the corresponding .js file by replacing .ts with .js
  jsfile="${tsfile%.ts}.js"
  
  # Check if the JavaScript file exists
  if [ -f "$jsfile" ]; then
    echo "Removing $jsfile"
    rm "$jsfile"
  fi
done

# Also clean up JavaScript test files
find tests -name "*.test.js" | while read -r jstest; do
  tstest="${jstest%.js}.ts"
  
  # Check if the TypeScript test exists
  if [ -f "$tstest" ]; then
    echo "Removing $jstest"
    rm "$jstest"
  fi
done

# Remove JavaScript configuration index file if it exists
if [ -f "config/index.js" ]; then
  echo "Removing config/index.js"
  rm config/index.js
fi

echo "Cleanup complete!"