#!/bin/bash

# Script to kill processes running on specific ports
# Usage: ./scripts/kill-ports.sh [port1] [port2] ...
# Or run without arguments to kill all known service ports

echo "🔪 Port Killer - Kill processes running on ports"
echo ""

# Default ports for all services
DEFAULT_PORTS=(
  3001  # NextJS Client
  7001  # Auth Service
  7002  # User Service
  7003  # Storage Service
  7004  # Blog Service
  7009  # PPoint Service
  7010  # NFT Service
  7011  # Eggymon Challenge Service
  7012  # News Feed Service (if exists)
  7013  # Payment Service
  7014  # Order Service
  7015  # Wallet Service
)

# Use provided ports or default ports
PORTS=("${@:-${DEFAULT_PORTS[@]}}")

for PORT in "${PORTS[@]}"; do
  echo "🔍 Checking port $PORT..."
  
  # Find process using the port (macOS)
  PID=$(lsof -ti :$PORT 2>/dev/null)
  
  if [ -z "$PID" ]; then
    echo "  ✅ Port $PORT is free"
  else
    echo "  ⚠️  Port $PORT is in use by PID: $PID"
    
    # Get process name
    PNAME=$(ps -p $PID -o comm= 2>/dev/null)
    echo "  📝 Process: $PNAME"
    
    # Kill the process
    echo "  🔪 Killing process $PID..."
    kill -9 $PID 2>/dev/null
    
    # Verify
    sleep 0.5
    if lsof -ti :$PORT >/dev/null 2>&1; then
      echo "  ❌ Failed to kill process on port $PORT"
    else
      echo "  ✅ Successfully freed port $PORT"
    fi
  fi
  echo ""
done

echo "🎉 Done! All specified ports have been checked."

