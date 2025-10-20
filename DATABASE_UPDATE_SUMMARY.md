# 🗄️ Database Update Summary

> **Date**: 2024
> **Action**: Updated all 9 NeonDB database connection strings
> **Status**: ✅ Completed

---

## 📊 Overview

Đã cập nhật **DATABASE_URL** cho tất cả 9 microservices sang các NeonDB instances mới tại region **ap-southeast-1**.

---

## ✅ Updated Services

| # | Service | Port | Old Region | New Region | Status |
|---|---------|------|-----------|------------|--------|
| 1 | Auth Service | 7001 | various | ap-southeast-1 | ✅ Updated |
| 2 | User Service | 7002 | various | ap-southeast-1 | ✅ Updated |
| 3 | Storage Service | 7003 | us-east-2 | ap-southeast-1 | ✅ Updated |
| 4 | Blog Service | 7004 | us-east-2 | ap-southeast-1 | ✅ Updated |
| 5 | P-Point Service | 7009 | us-east-2 | ap-southeast-1 | ✅ Updated |
| 6 | NFT Service | 7010 | us-east-2 | ap-southeast-1 | ✅ Updated |
| 7 | Challenge Service | 7011 | us-west-2 | ap-southeast-1 | ✅ Updated |
| 8 | Payment Service | 7013 | us-west-2 | ap-southeast-1 | ✅ Updated |
| 9 | Wallet Service | 7015 | us-east-1 | ap-southeast-1 | ✅ Updated |

---

## 📝 Changes Made

### Files Updated

```bash
✅ services/auth-service/.env
✅ services/user-service/.env
✅ services/storage-service/.env
✅ services/blog-service/.env
✅ services/ppoint-service/.env
✅ services/nft-service/.env
✅ services/eggymon-challenge-service/.env
✅ services/payment-service/.env
✅ services/wallet-service/.env
```

### Updated Configuration

**Common Changes:**
- ✅ Updated `DATABASE_URL` to new NeonDB instances
- ✅ Updated `DIRECT_URL` (where applicable)
- ✅ All databases now in **ap-southeast-1** region
- ✅ All using **neondb** database name (standardized)
- ✅ SSL mode: `sslmode=require&channel_binding=require`

---

## 🔑 New Database Credentials

### 1. Auth Service (Port 7001)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_TIFjk7Mi0aJl@ep-frosty-dawn-a1yvyy4z-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 2. User Service (Port 7002)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_xHmRNz0JYXl9@ep-fragrant-rain-a1u9sihy-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 3. Storage Service (Port 7003)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_8xClo3bEMpys@ep-noisy-bread-a11bbgoe-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 4. Blog Service (Port 7004)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_1RT7ejqNvtAP@ep-odd-poetry-a1f1ijly-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 5. P-Point Service (Port 7009)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_b5nukXHc9hZf@ep-solitary-sea-a1a2nexa-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 6. NFT Service (Port 7010)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_gle6bVNuR3HG@ep-noisy-feather-a1cfpkej-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 7. Challenge Service (Port 7011)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_reP48jgZncSC@ep-autumn-union-a16li5g1-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 8. Payment Service (Port 7013)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_VmrAq8IzbH1Z@ep-shiny-water-a1iz8tlu-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

### 9. Wallet Service (Port 7015)
```bash
DATABASE_URL="postgresql://neondb_owner:npg_M8yf5KQkLXzH@ep-holy-union-a1t6er4e-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

---

## 🚀 Next Steps

### 1. Regenerate Prisma Clients

**Run this script to regenerate all Prisma clients:**

```bash
# Make script executable
chmod +x scripts/regenerate-prisma-clients.sh

# Run the script
./scripts/regenerate-prisma-clients.sh
```

**Or manually for each service:**

```bash
# Auth Service
cd services/auth-service && npx prisma generate && cd ../..

# User Service
cd services/user-service && npx prisma generate && cd ../..

# Storage Service
cd services/storage-service && npx prisma generate && cd ../..

# Blog Service
cd services/blog-service && npx prisma generate && cd ../..

# P-Point Service
cd services/ppoint-service && npx prisma generate && cd ../..

# NFT Service
cd services/nft-service && npx prisma generate && cd ../..

# Challenge Service
cd services/eggymon-challenge-service && npx prisma generate && cd ../..

# Payment Service
cd services/payment-service && npx prisma generate && cd ../..

# Wallet Service
cd services/wallet-service && npx prisma generate && cd ../..
```

### 2. Run Database Migrations

**Push schema to new databases:**

```bash
# For each service
cd services/[service-name]
npx prisma db push
# or
npx prisma migrate deploy
```

### 3. Verify Database Connections

**Run verification script:**

```bash
chmod +x scripts/verify-database-connections.sh
./scripts/verify-database-connections.sh
```

**Or test manually:**

```bash
# Test each service health endpoint
curl http://localhost:7001/health  # Auth
curl http://localhost:7002/health  # User
curl http://localhost:7003/health  # Storage
curl http://localhost:7004/health  # Blog
curl http://localhost:7009/health  # P-Point
curl http://localhost:7010/health  # NFT
curl http://localhost:7011/health  # Challenge
curl http://localhost:7013/health  # Payment
curl http://localhost:7015/health  # Wallet
```

### 4. Start Services

```bash
# Start all services
npm run dev

# Or start individually
npm run dev:auth
npm run dev:user
npm run dev:storage
npm run dev:blog
# ... etc
```

---

## ⚠️ Important Notes

### 🔴 **Data Migration Required**

The databases are **NEW INSTANCES**. You need to:

1. **Export data from old databases** (if any):
   ```bash
   pg_dump OLD_DATABASE_URL > backup_[service_name].sql
   ```

2. **Import data to new databases**:
   ```bash
   psql NEW_DATABASE_URL < backup_[service_name].sql
   ```

3. **Or run database seeders**:
   ```bash
   cd services/auth-service
   npx prisma db seed
   ```

### 🔴 **Schema Sync**

Make sure schemas are synced:

```bash
# Push schema without migration
npx prisma db push

# Or create and apply migration
npx prisma migrate dev --name init_new_database
npx prisma migrate deploy
```

### 🔴 **Connection Pooling**

All new connections use NeonDB pooler:
- `*-pooler.ap-southeast-1.aws.neon.tech`
- Connection pooling enabled by default
- Max connections handled by NeonDB

### 🔴 **SSL/TLS**

All connections require SSL:
- `sslmode=require`
- `channel_binding=require`

---

## 🛠️ Troubleshooting

### Connection Issues

**Problem**: Cannot connect to database

**Solutions**:
1. Verify DATABASE_URL is correct in `.env`
2. Check NeonDB dashboard for database status
3. Ensure IP is whitelisted (if applicable)
4. Test connection manually:
   ```bash
   psql "postgresql://neondb_owner:password@endpoint/neondb"
   ```

### Prisma Generate Fails

**Problem**: Prisma client generation fails

**Solutions**:
1. Delete existing generated client:
   ```bash
   rm -rf prisma/generated
   ```
2. Clear node_modules and reinstall:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```
3. Run generate again:
   ```bash
   npx prisma generate
   ```

### Schema Out of Sync

**Problem**: Schema doesn't match database

**Solutions**:
1. Pull schema from database:
   ```bash
   npx prisma db pull
   ```
2. Push schema to database:
   ```bash
   npx prisma db push
   ```
3. Or run migrations:
   ```bash
   npx prisma migrate deploy
   ```

---

## 📋 Checklist

**Before starting services:**

- [x] ✅ All `.env` files updated
- [ ] ⏳ Prisma clients regenerated
- [ ] ⏳ Database connections verified
- [ ] ⏳ Schemas synced (db push/migrate)
- [ ] ⏳ Data migrated (if needed)
- [ ] ⏳ Services started and tested
- [ ] ⏳ Health checks passing

**Run these commands:**

```bash
# 1. Regenerate Prisma clients
./scripts/regenerate-prisma-clients.sh

# 2. Verify connections
./scripts/verify-database-connections.sh

# 3. Start services
npm run dev

# 4. Test health endpoints
curl http://localhost:7001/health
curl http://localhost:7002/health
# ... etc
```

---

## 📞 Support

**If you encounter issues:**

1. Check service logs in terminal
2. Verify `.env` file has correct DATABASE_URL
3. Test database connection with `psql` command
4. Check NeonDB dashboard for database status
5. Review error messages in `npm run dev` output

**Common Commands:**

```bash
# Check if port is in use
lsof -ti:7001 | xargs kill -9

# Restart a service
cd services/auth-service
npm run dev

# Check database with Prisma Studio
cd services/auth-service
npx prisma studio
```

---

## ✨ Benefits of New Setup

### 🌏 **Region Consistency**
- All databases now in **ap-southeast-1** (Singapore)
- Lower latency for Asia-Pacific users
- Consistent network performance

### 🗄️ **Standardized Database Names**
- All using `neondb` database name
- Easier to manage and maintain
- Consistent naming convention

### 🔒 **Enhanced Security**
- All connections use SSL/TLS
- Channel binding for extra security
- Pooler for connection management

### ⚡ **Better Performance**
- NeonDB auto-scaling
- Connection pooling enabled
- Optimized for serverless

---

**Updated**: 2024
**Status**: ✅ All database URLs successfully updated
**Next**: Regenerate Prisma clients and verify connections

