# 🗄️ Farm Service Database Design

## 📊 Database Overview

**Database Name**: `farmdb`  
**Type**: PostgreSQL (NeonDB)  
**Estimated Tables**: 25+  
**Estimated Storage**: 500GB+ (with media files)

## 📑 Core Tables

### 1. 🗺️ Location Management

#### `provinces`
```sql
CREATE TABLE provinces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    region VARCHAR(50) NOT NULL, -- 'north', 'central', 'south', 'highland'
    area_km2 DECIMAL(10,2),
    population INTEGER,
    climate_zone VARCHAR(50),
    average_rainfall DECIMAL(10,2), -- mm/year
    average_temperature DECIMAL(5,2), -- Celsius
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for region queries
CREATE INDEX idx_provinces_region ON provinces(region);
```

#### `districts`
```sql
CREATE TABLE districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    province_id UUID REFERENCES provinces(id),
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    terrain_type VARCHAR(50), -- 'delta', 'mountain', 'coastal', 'urban'
    soil_quality JSONB, -- {pH, nutrients, organic_matter}
    water_availability VARCHAR(20), -- 'abundant', 'moderate', 'scarce'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `land_plots`
```sql
CREATE TABLE land_plots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID REFERENCES districts(id),
    plot_code VARCHAR(50) UNIQUE NOT NULL,
    area_m2 DECIMAL(10,2) NOT NULL,
    plot_type VARCHAR(30), -- 'field', 'pond', 'barn', 'greenhouse'
    soil_data JSONB,
    coordinates JSONB, -- {lat, lng, polygon}
    elevation DECIMAL(8,2), -- meters
    water_source VARCHAR(50),
    infrastructure JSONB, -- {electricity, road_access, irrigation}
    base_price_per_m2 DECIMAL(12,2),
    status VARCHAR(20) DEFAULT 'available', -- 'available', 'rented', 'maintenance'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Spatial index for location queries
CREATE INDEX idx_land_plots_location ON land_plots USING GIN(coordinates);
```

### 2. 👤 User Farm Management

#### `user_farms`
```sql
CREATE TABLE user_farms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL, -- from user-service
    farm_name VARCHAR(200) NOT NULL,
    farm_level INTEGER DEFAULT 1,
    experience_points INTEGER DEFAULT 0,
    total_revenue DECIMAL(15,2) DEFAULT 0,
    total_profit DECIMAL(15,2) DEFAULT 0,
    achievements JSONB DEFAULT '[]',
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id)
);
```

#### `land_rentals`
```sql
CREATE TABLE land_rentals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_farm_id UUID REFERENCES user_farms(id),
    land_plot_id UUID REFERENCES land_plots(id),
    rental_start TIMESTAMP NOT NULL,
    rental_end TIMESTAMP NOT NULL,
    rental_price_total DECIMAL(12,2) NOT NULL,
    payment_status VARCHAR(20) DEFAULT 'pending',
    payment_transaction_id UUID, -- from wallet-service
    contract_terms JSONB,
    status VARCHAR(20) DEFAULT 'active', -- 'active', 'expired', 'cancelled'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(land_plot_id, rental_start) -- Prevent double booking
);
```

### 3. 🌱 Crop Management

#### `crop_types`
```sql
CREATE TABLE crop_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50), -- 'grain', 'vegetable', 'fruit', 'industrial'
    scientific_name VARCHAR(200),
    growth_duration_days INTEGER,
    optimal_conditions JSONB, -- {temp_min, temp_max, humidity, pH, nutrients}
    water_requirement VARCHAR(20), -- 'low', 'medium', 'high'
    difficulty_level INTEGER, -- 1-5
    base_yield_per_m2 DECIMAL(10,3), -- kg
    base_price_per_kg DECIMAL(12,2),
    seasonal_price_variation JSONB, -- Monthly price factors
    disease_resistance JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `planted_crops`
```sql
CREATE TABLE planted_crops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    land_rental_id UUID REFERENCES land_rentals(id),
    crop_type_id UUID REFERENCES crop_types(id),
    planted_area_m2 DECIMAL(10,2),
    planted_at TIMESTAMP NOT NULL,
    expected_harvest_at TIMESTAMP NOT NULL,
    growth_stage VARCHAR(30), -- 'seeding', 'growing', 'flowering', 'fruiting', 'ready'
    health_status INTEGER DEFAULT 100, -- 0-100
    fertilizer_applied JSONB DEFAULT '[]',
    pesticide_applied JSONB DEFAULT '[]',
    water_supplied JSONB DEFAULT '[]', -- Daily water log
    weather_impacts JSONB DEFAULT '[]',
    actual_harvest_at TIMESTAMP,
    yield_kg DECIMAL(10,3),
    quality_grade VARCHAR(10), -- 'A', 'B', 'C'
    status VARCHAR(20) DEFAULT 'growing',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 4. 🐄 Livestock Management

#### `livestock_types`
```sql
CREATE TABLE livestock_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50), -- 'poultry', 'swine', 'cattle', 'aquatic'
    breed VARCHAR(100),
    growth_duration_days INTEGER,
    feed_requirement JSONB, -- Daily feed by growth stage
    space_requirement_m2 DECIMAL(10,2),
    optimal_conditions JSONB,
    disease_risks JSONB,
    base_weight_kg DECIMAL(10,2),
    base_price_per_kg DECIMAL(12,2),
    byproducts JSONB, -- eggs, milk, etc.
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `livestock_batches`
```sql
CREATE TABLE livestock_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    land_rental_id UUID REFERENCES land_rentals(id),
    livestock_type_id UUID REFERENCES livestock_types(id),
    batch_code VARCHAR(100) UNIQUE NOT NULL,
    initial_quantity INTEGER NOT NULL,
    current_quantity INTEGER NOT NULL,
    started_at TIMESTAMP NOT NULL,
    expected_harvest_at TIMESTAMP NOT NULL,
    growth_stage VARCHAR(30),
    average_weight_kg DECIMAL(10,2),
    health_status INTEGER DEFAULT 100,
    feed_consumed JSONB DEFAULT '{}',
    medication_history JSONB DEFAULT '[]',
    mortality_rate DECIMAL(5,2) DEFAULT 0,
    harvest_data JSONB,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 5. 💰 Market & Trading

#### `market_prices`
```sql
CREATE TABLE market_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_type VARCHAR(50), -- 'crop', 'livestock', 'aquatic'
    product_id UUID, -- References to crop_types or livestock_types
    province_id UUID REFERENCES provinces(id),
    price_date DATE NOT NULL,
    min_price DECIMAL(12,2),
    max_price DECIMAL(12,2),
    average_price DECIMAL(12,2),
    volume_traded DECIMAL(15,2),
    price_trend VARCHAR(10), -- 'up', 'down', 'stable'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(product_type, product_id, province_id, price_date)
);
```

#### `harvest_records`
```sql
CREATE TABLE harvest_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_farm_id UUID REFERENCES user_farms(id),
    source_type VARCHAR(20), -- 'crop', 'livestock'
    source_id UUID, -- planted_crops.id or livestock_batches.id
    harvest_date TIMESTAMP NOT NULL,
    quantity DECIMAL(15,3),
    unit VARCHAR(20), -- 'kg', 'pieces', 'liters'
    quality_grade VARCHAR(10),
    storage_location VARCHAR(100),
    expiry_date DATE,
    status VARCHAR(20) DEFAULT 'stored', -- 'stored', 'sold', 'processed', 'spoiled'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `sales_transactions`
```sql
CREATE TABLE sales_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    harvest_record_id UUID REFERENCES harvest_records(id),
    buyer_type VARCHAR(30), -- 'market', 'player', 'npc', 'export'
    buyer_id UUID,
    quantity_sold DECIMAL(15,3),
    unit_price DECIMAL(12,2),
    total_revenue DECIMAL(15,2),
    transaction_fee DECIMAL(12,2),
    net_revenue DECIMAL(15,2),
    payment_method VARCHAR(30),
    wallet_transaction_id UUID, -- from wallet-service
    delivery_status VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 6. 🌦️ Weather & Events

#### `weather_data`
```sql
CREATE TABLE weather_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID REFERENCES districts(id),
    date DATE NOT NULL,
    temperature_min DECIMAL(5,2),
    temperature_max DECIMAL(5,2),
    humidity INTEGER,
    rainfall_mm DECIMAL(10,2),
    wind_speed_kmh DECIMAL(10,2),
    weather_condition VARCHAR(50), -- 'sunny', 'rainy', 'stormy', etc.
    uv_index INTEGER,
    forecast_accuracy INTEGER, -- percentage
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(district_id, date)
);
```

#### `weather_events`
```sql
CREATE TABLE weather_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(50), -- 'drought', 'flood', 'storm', 'frost'
    severity VARCHAR(20), -- 'mild', 'moderate', 'severe'
    affected_provinces JSONB, -- Array of province IDs
    start_date DATE NOT NULL,
    end_date DATE,
    impact_description TEXT,
    damage_multiplier DECIMAL(3,2), -- 0.5 = 50% damage
    compensation_available BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 7. 🎮 Game Mechanics

#### `farming_tasks`
```sql
CREATE TABLE farming_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_type VARCHAR(50), -- 'daily', 'weekly', 'seasonal', 'achievement'
    name VARCHAR(200) NOT NULL,
    description TEXT,
    requirements JSONB,
    rewards JSONB, -- {experience, ppoints, items}
    is_repeatable BOOLEAN DEFAULT TRUE,
    cooldown_hours INTEGER,
    difficulty INTEGER, -- 1-5
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

#### `user_tasks`
```sql
CREATE TABLE user_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_farm_id UUID REFERENCES user_farms(id),
    farming_task_id UUID REFERENCES farming_tasks(id),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    progress JSONB DEFAULT '{}',
    rewards_claimed BOOLEAN DEFAULT FALSE,
    UNIQUE(user_farm_id, farming_task_id, assigned_at)
);
```

#### `seasonal_events`
```sql
CREATE TABLE seasonal_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    special_crops JSONB, -- Exclusive event crops
    bonus_multipliers JSONB, -- {experience: 2, revenue: 1.5}
    event_currency VARCHAR(50),
    rewards_shop JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 8. 🏆 Analytics & Leaderboards

#### `farm_analytics`
```sql
CREATE TABLE farm_analytics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_farm_id UUID REFERENCES user_farms(id),
    date DATE NOT NULL,
    metrics JSONB, -- Daily aggregated metrics
    /*
    {
        revenue: 1000000,
        expenses: 800000,
        profit: 200000,
        crops_harvested: 500,
        livestock_sold: 50,
        tasks_completed: 10,
        play_time_minutes: 120
    }
    */
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_farm_id, date)
);
```

#### `leaderboards`
```sql
CREATE TABLE leaderboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period VARCHAR(20), -- 'daily', 'weekly', 'monthly', 'all_time'
    category VARCHAR(50), -- 'revenue', 'profit', 'level', 'crops', 'livestock'
    user_farm_id UUID REFERENCES user_farms(id),
    rank INTEGER NOT NULL,
    score DECIMAL(20,2) NOT NULL,
    previous_rank INTEGER,
    snapshot_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(period, category, user_farm_id, snapshot_date)
);
```

### 9. 🔗 NFT Integration

#### `farm_nfts`
```sql
CREATE TABLE farm_nfts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nft_id UUID, -- from nft-service
    asset_type VARCHAR(50), -- 'land_plot', 'rare_seed', 'special_animal'
    asset_id UUID, -- Reference to specific asset
    user_farm_id UUID REFERENCES user_farms(id),
    minted_at TIMESTAMP,
    blockchain_tx_hash VARCHAR(100),
    metadata JSONB,
    rarity VARCHAR(20), -- 'common', 'rare', 'epic', 'legendary'
    tradeable BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔍 Key Indexes

```sql
-- Performance indexes
CREATE INDEX idx_planted_crops_status ON planted_crops(status);
CREATE INDEX idx_livestock_batches_status ON livestock_batches(status);
CREATE INDEX idx_land_rentals_user ON land_rentals(user_farm_id);
CREATE INDEX idx_land_rentals_status ON land_rentals(status);
CREATE INDEX idx_harvest_records_user ON harvest_records(user_farm_id);
CREATE INDEX idx_market_prices_date ON market_prices(price_date);
CREATE INDEX idx_weather_data_date ON weather_data(date);

-- Analytics indexes
CREATE INDEX idx_farm_analytics_date ON farm_analytics(date);
CREATE INDEX idx_sales_transactions_date ON sales_transactions(created_at);
```

## 📊 Database Size Estimates

| Table | Estimated Rows | Storage |
|-------|---------------|---------|
| provinces | 63 | 1 MB |
| districts | 700 | 10 MB |
| land_plots | 100,000 | 500 MB |
| user_farms | 1,000,000 | 2 GB |
| planted_crops | 10,000,000 | 20 GB |
| livestock_batches | 5,000,000 | 10 GB |
| weather_data | 10,000,000 | 5 GB |
| market_prices | 50,000,000 | 25 GB |
| Total | ~80M rows | ~65 GB |

## 🔐 Security Considerations

1. **Row Level Security (RLS)** for user data isolation
2. **Encrypted columns** for sensitive financial data
3. **Audit logs** for all transactions
4. **Backup strategy**: Daily snapshots, 30-day retention
5. **Read replicas** for analytics queries