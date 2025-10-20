#!/bin/bash

# Script to restart a specific service
# Usage: ./scripts/restart-service.sh [service-name]
# Example: ./scripts/restart-service.sh auth

set -e

SERVICE=$1

if [ -z "$SERVICE" ]; then
  echo "❌ Error: Service name is required"
  echo ""
  echo "Usage: ./scripts/restart-service.sh [service-name]"
  echo ""
  echo "Available services:"
  echo "  - auth        (Port 7001)"
  echo "  - user        (Port 7002)"
  echo "  - storage     (Port 7003)"
  echo "  - blog        (Port 7004)"
  echo "  - point       (Port 7009)"
  echo "  - nft         (Port 7010)"
  echo "  - challenge   (Port 7011)"
  echo "  - payment     (Port 7013)"
  echo "  - wallet      (Port 7015)"
  echo "  - client      (Port 3001)"
  exit 1
fi

# Map service name to port and npm script
declare -A SERVICE_PORTS=(
  [auth]=7001
  [user]=7002
  [storage]=7003
  [blog]=7004
  [point]=7009
  [nft]=7010
  [challenge]=7011
  [payment]=7013
  [wallet]=7015
  [client]=3001
)

declare -A NPM_SCRIPTS=(
  [auth]="dev:auth"
  [user]="dev:user"
  [storage]="dev:storage"
  [blog]="dev:blog"
  [point]="dev:point"
  [nft]="dev:nft"
  [challenge]="dev:challenge"
  [payment]="dev:payment"
  [wallet]="dev:wallet"
  [client]="dev:client"
)

PORT=${SERVICE_PORTS[$SERVICE]}
NPM_SCRIPT=${NPM_SCRIPTS[$SERVICE]}

if [ -z "$PORT" ]; then
  echo "❌ Error: Unknown service '$SERVICE'"
  exit 1
fi

echo "🔄 Restarting $SERVICE service (Port $PORT)..."
echo ""

# Step 1: Kill existing process on port
echo "🔪 Killing existing process on port $PORT..."
PID=$(lsof -ti :$PORT 2>/dev/null)

if [ -n "$PID" ]; then
  kill -9 $PID 2>/dev/null
  sleep 1
  echo "  ✅ Process killed"
else
  echo "  ℹ️  No process running on port $PORT"
fi

# Step 2: Start service
echo ""
echo "🚀 Starting $SERVICE service..."
echo "📝 Running: npm run $NPM_SCRIPT"
echo ""
echo "Press Ctrl+C to stop the service"
echo "----------------------------------------"
echo ""

npm run $NPM_SCRIPT

