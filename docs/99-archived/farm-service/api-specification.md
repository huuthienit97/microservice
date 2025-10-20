# 🔌 Farm Service API Specification

## 📋 API Overview

**Base URL**: `http://localhost:7016`  
**API Version**: `v1`  
**Authentication**: JWT Bearer Token (from auth-service)  
**Documentation**: Swagger UI at `/api-docs`

## 🔐 Authentication

All endpoints require authentication unless marked as `[Public]`.

```http
Authorization: Bearer <jwt_token>
```

## 📍 Location APIs

### Get All Provinces `[Public]`
```http
GET /api/v1/locations/provinces
```

**Query Parameters**:
- `region`: Filter by region (north, central, south, highland)
- `search`: Search by name

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "code": "HN",
      "name": "Hà Nội",
      "region": "north",
      "area_km2": 3358.6,
      "climate_zone": "tropical_monsoon",
      "average_rainfall": 1676,
      "average_temperature": 24.1
    }
  ]
}
```

### Get Districts by Province
```http
GET /api/v1/locations/provinces/:provinceId/districts
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "Ba Đình",
      "terrain_type": "urban",
      "soil_quality": {
        "pH": 6.5,
        "nutrients": "medium",
        "organic_matter": 2.5
      },
      "water_availability": "abundant"
    }
  ]
}
```

### Search Available Land Plots
```http
GET /api/v1/locations/land-plots/available
```

**Query Parameters**:
- `province_id`: Filter by province
- `district_id`: Filter by district
- `plot_type`: field, pond, barn, greenhouse
- `min_area`: Minimum area in m²
- `max_area`: Maximum area in m²
- `max_price`: Maximum price per m²

**Response**:
```json
{
  "success": true,
  "data": {
    "plots": [
      {
        "id": "uuid",
        "plot_code": "HN-BD-001",
        "area_m2": 1000,
        "plot_type": "field",
        "coordinates": {
          "lat": 21.0285,
          "lng": 105.8542
        },
        "base_price_per_m2": 50000,
        "soil_data": {
          "type": "alluvial",
          "fertility": "high"
        },
        "infrastructure": {
          "electricity": true,
          "road_access": "paved",
          "irrigation": "canal"
        }
      }
    ],
    "total": 150,
    "page": 1,
    "limit": 20
  }
}
```

### Get Land Plot Details
```http
GET /api/v1/locations/land-plots/:plotId
```

**Response includes**: Full plot details, suitable crops, historical yields, weather patterns

## 🌾 Farm Management APIs

### Create/Get User Farm
```http
POST /api/v1/farms
GET /api/v1/farms/me
```

**POST Body**:
```json
{
  "farm_name": "Happy Farm",
  "initial_capital": 50000000
}
```

### Rent Land Plot
```http
POST /api/v1/farms/rentals
```

**Body**:
```json
{
  "land_plot_id": "uuid",
  "rental_duration_months": 6,
  "payment_method": "wallet"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "rental_id": "uuid",
    "contract": {
      "start_date": "2024-01-15",
      "end_date": "2024-07-15",
      "total_cost": 30000000,
      "payment_status": "completed"
    }
  }
}
```

### Get My Rentals
```http
GET /api/v1/farms/rentals
```

**Query Parameters**:
- `status`: active, expired, all
- `include`: plots, crops, livestock

## 🌱 Crop Management APIs

### Get Crop Catalog
```http
GET /api/v1/crops/catalog
```

**Query Parameters**:
- `category`: grain, vegetable, fruit, industrial
- `suitable_for`: province_id or district_id
- `difficulty`: 1-5
- `growth_time_max`: Maximum days

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "code": "RICE_ST25",
      "name": "Gạo ST25",
      "category": "grain",
      "growth_duration_days": 100,
      "difficulty_level": 2,
      "base_yield_per_m2": 0.7,
      "current_price_per_kg": 25000,
      "optimal_conditions": {
        "temperature": { "min": 20, "max": 35 },
        "water": "high",
        "soil_pH": { "min": 5.5, "max": 7.0 }
      }
    }
  ]
}
```

### Plant Crops
```http
POST /api/v1/farms/crops/plant
```

**Body**:
```json
{
  "land_rental_id": "uuid",
  "crop_type_id": "uuid",
  "area_m2": 500,
  "planting_method": "direct_seeding"
}
```

### Get My Crops
```http
GET /api/v1/farms/crops
```

**Query Parameters**:
- `status`: growing, ready, harvested
- `rental_id`: Filter by rental

**Response includes**: Growth progress, health status, expected yield, care recommendations

### Apply Fertilizer/Pesticide
```http
POST /api/v1/farms/crops/:cropId/care
```

**Body**:
```json
{
  "care_type": "fertilizer",
  "product_id": "uuid",
  "quantity_kg": 50,
  "application_method": "broadcast"
}
```

### Water Crops
```http
POST /api/v1/farms/crops/:cropId/water
```

**Body**:
```json
{
  "water_amount_liters": 1000,
  "irrigation_method": "drip"
}
```

### Harvest Crop
```http
POST /api/v1/farms/crops/:cropId/harvest
```

**Response**:
```json
{
  "success": true,
  "data": {
    "harvest_id": "uuid",
    "yield_kg": 350,
    "quality_grade": "A",
    "market_value": 8750000,
    "storage_location": "warehouse_01"
  }
}
```

## 🐄 Livestock Management APIs

### Get Livestock Catalog
```http
GET /api/v1/livestock/catalog
```

**Similar structure to crops catalog**

### Start Livestock Batch
```http
POST /api/v1/farms/livestock/start
```

**Body**:
```json
{
  "land_rental_id": "uuid",
  "livestock_type_id": "uuid",
  "initial_quantity": 100,
  "purchase_price_per_unit": 50000
}
```

### Feed Livestock
```http
POST /api/v1/farms/livestock/:batchId/feed
```

**Body**:
```json
{
  "feed_type_id": "uuid",
  "quantity_kg": 200
}
```

### Health Check/Vaccination
```http
POST /api/v1/farms/livestock/:batchId/health
```

**Body**:
```json
{
  "check_type": "vaccination",
  "vaccine_id": "uuid",
  "veterinarian_id": "uuid"
}
```

### Harvest Livestock
```http
POST /api/v1/farms/livestock/:batchId/harvest
```

**Body**:
```json
{
  "harvest_quantity": 95,
  "average_weight_kg": 2.5
}
```

## 💰 Market & Trading APIs

### Get Market Prices
```http
GET /api/v1/market/prices
```

**Query Parameters**:
- `product_type`: crop, livestock
- `product_id`: Specific product
- `province_id`: Location filter
- `date_from`: Start date
- `date_to`: End date

**Response**:
```json
{
  "success": true,
  "data": {
    "prices": [
      {
        "date": "2024-01-15",
        "product": "Gạo ST25",
        "province": "An Giang",
        "min_price": 24000,
        "max_price": 26000,
        "average_price": 25000,
        "price_trend": "up",
        "volume_traded": 150000
      }
    ],
    "forecast": {
      "next_7_days": "stable",
      "next_30_days": "up",
      "confidence": 85
    }
  }
}
```

### Sell Harvest
```http
POST /api/v1/market/sell
```

**Body**:
```json
{
  "harvest_record_id": "uuid",
  "quantity": 300,
  "buyer_type": "market",
  "price_per_kg": 25000
}
```

### Get Sales History
```http
GET /api/v1/market/sales
```

**Query Parameters**:
- `date_from`: Start date
- `date_to`: End date
- `product_type`: Filter by type

## 🌦️ Weather APIs

### Get Current Weather
```http
GET /api/v1/weather/current/:districtId
```

**Response**:
```json
{
  "success": true,
  "data": {
    "date": "2024-01-15",
    "temperature": {
      "current": 28,
      "min": 22,
      "max": 32
    },
    "humidity": 75,
    "rainfall_mm": 0,
    "weather_condition": "partly_cloudy",
    "uv_index": 7,
    "farming_advice": "Good conditions for most crops"
  }
}
```

### Get Weather Forecast
```http
GET /api/v1/weather/forecast/:districtId
```

**Query Parameters**:
- `days`: 1-14 (default: 7)

### Get Weather Alerts
```http
GET /api/v1/weather/alerts
```

**Query Parameters**:
- `province_id`: Filter by province
- `severity`: mild, moderate, severe

## 🎮 Game Mechanics APIs

### Get Available Tasks
```http
GET /api/v1/tasks/available
```

**Response**:
```json
{
  "success": true,
  "data": {
    "daily": [
      {
        "id": "uuid",
        "name": "Water 100 plants",
        "progress": "45/100",
        "rewards": {
          "experience": 50,
          "ppoints": 10
        }
      }
    ],
    "weekly": [],
    "seasonal": []
  }
}
```

### Complete Task
```http
POST /api/v1/tasks/:taskId/complete
```

### Get Leaderboards
```http
GET /api/v1/leaderboards
```

**Query Parameters**:
- `period`: daily, weekly, monthly, all_time
- `category`: revenue, profit, level, crops

### Get Seasonal Event
```http
GET /api/v1/events/current
```

## 📊 Analytics APIs

### Get Farm Analytics
```http
GET /api/v1/analytics/farm
```

**Query Parameters**:
- `period`: day, week, month, year
- `metrics`: revenue, expenses, profit, yield

**Response**:
```json
{
  "success": true,
  "data": {
    "period": "month",
    "metrics": {
      "revenue": 45000000,
      "expenses": 32000000,
      "profit": 13000000,
      "profit_margin": 28.9,
      "crops_harvested": 1500,
      "livestock_sold": 200
    },
    "charts": {
      "daily_revenue": [...],
      "crop_performance": [...],
      "expense_breakdown": {...}
    }
  }
}
```

### Get Crop Performance Report
```http
GET /api/v1/analytics/crops/:cropTypeId
```

**Response includes**: Yield comparison, profit analysis, optimal conditions

## 🔗 NFT Integration APIs

### Mint Land NFT
```http
POST /api/v1/nft/mint/land
```

**Body**:
```json
{
  "land_plot_id": "uuid",
  "nft_metadata": {
    "name": "Premium Rice Field #001",
    "description": "1000m² fertile land in Mekong Delta",
    "attributes": [...]
  }
}
```

### Get My NFTs
```http
GET /api/v1/nft/my-assets
```

### Trade NFT
```http
POST /api/v1/nft/trade
```

**Body**:
```json
{
  "nft_id": "uuid",
  "action": "list_for_sale",
  "price": 100000000,
  "currency": "VND"
}
```

## 🚀 WebSocket Events

**Connection**: `ws://localhost:7016/ws`

### Subscribe to Events
```javascript
// Client subscribes to events
{
  "action": "subscribe",
  "events": ["weather_update", "market_price", "crop_status"]
}
```

### Real-time Events
- `weather_update`: Weather changes affecting farms
- `market_price`: Price fluctuations
- `crop_status`: Growth stage changes
- `task_complete`: Task completion notifications
- `harvest_ready`: Crops ready for harvest

## 📝 Common Response Formats

### Success Response
```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2024-01-15T10:30:00Z",
    "version": "1.0"
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "Not enough funds in wallet",
    "details": {}
  }
}
```

### Pagination
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```

## 🔒 Rate Limiting

- **Authenticated users**: 1000 requests/hour
- **Game actions**: 100 requests/minute
- **Market operations**: 50 requests/minute
- **Analytics**: 100 requests/hour