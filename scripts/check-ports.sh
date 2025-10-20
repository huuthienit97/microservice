#!/bin/bash

# Script to check which ports are in use
# Usage: ./scripts/check-ports.sh

echo "🔍 Port Status Checker"
echo ""
echo "Checking all service ports..."
echo ""

# Service ports (format: port|service)
SERVICES=(
  "3001|NextJS Client"
  "7001|Auth Service"
  "7002|User Service"
  "7003|Storage Service"
  "7004|Blog Service"
  "7009|PPoint Service"
  "7010|NFT Service"
  "7011|Eggymon Challenge"
  "7012|News Feed Service"
  "7013|Payment Service"
  "7014|Order Service"
  "7015|Wallet Service"
)

# Table header
printf "%-8s %-25s %-10s %-10s %s\n" "PORT" "SERVICE" "STATUS" "PID" "PROCESS"
printf "%s\n" "--------------------------------------------------------------------------------"

for SERVICE_ENTRY in "${SERVICES[@]}"; do
  PORT=$(echo "$SERVICE_ENTRY" | cut -d'|' -f1)
  SERVICE=$(echo "$SERVICE_ENTRY" | cut -d'|' -f2)
  PID=$(lsof -ti :$PORT 2>/dev/null)
  
  if [ -z "$PID" ]; then
    printf "%-8s %-25s %-10s %-10s %s\n" "$PORT" "$SERVICE" "🟢 FREE" "-" "-"
  else
    PNAME=$(ps -p $PID -o comm= 2>/dev/null | xargs basename)
    printf "%-8s %-25s %-10s %-10s %s\n" "$PORT" "$SERVICE" "🔴 IN USE" "$PID" "$PNAME"
  fi
done | sort -n

echo ""
echo "💡 To kill a specific port: ./scripts/kill-ports.sh [port]"
echo "💡 To kill all ports: ./scripts/kill-ports.sh"

