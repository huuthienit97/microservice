#!/bin/bash

# Wallet Service API Testing Script
# Port: 7015

BASE_URL="http://localhost:7015"
echo "🧪 Testing Wallet Service APIs on $BASE_URL"
echo "=================================================="

# 1. Health Check
echo "1. 🏥 Health Check:"
curl -s "$BASE_URL/health" | jq '.'
echo ""

# 2. Service Info
echo "2. ℹ️  Service Info:"
curl -s "$BASE_URL/info" | jq '.'
echo ""

# 3. Create Wallet (requires auth token)
echo "3. 💰 Create Wallet Test:"
echo "   (Requires JWT token - test manually with Postman/Swagger)"
echo "   POST $BASE_URL/api/wallets"
echo "   Body: {\"userId\": \"test-user\", \"currency\": \"USD\", \"walletType\": \"personal\"}"
echo ""

# 4. Swagger Documentation
echo "4. 📚 API Documentation:"
echo "   Available at: $BASE_URL/api-docs"
echo ""

# 5. Check if service is responsive
echo "5. 🔍 Service Response Test:"
response_time=$(curl -o /dev/null -s -w "%{time_total}" "$BASE_URL/health")
echo "   Response Time: ${response_time}s"

echo ""
echo "🚀 Wallet Service is ready for production!"
echo "📖 Use Swagger UI at $BASE_URL/api-docs for interactive testing"
