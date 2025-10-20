# 🌾 Farm Service - Digital Agriculture Game Platform

## 📋 Tổng quan

Farm Service là microservice game nông nghiệp số hoá, cho phép người dùng đầu tư và quản lý hoạt động nông nghiệp ảo dựa trên dữ liệu thực tế về vùng miền, thời tiết và thị trường tại Việt Nam.

### 🎯 Mục tiêu

1. **Gamification nông nghiệp**: Biến hoạt động nông nghiệp thành game thú vị và có lợi nhuận
2. **Giáo dục**: Cung cấp kiến thức về nông nghiệp, địa lý, kinh tế vùng miền
3. **Đầu tư thông minh**: Sử dụng Big Data và AI để tối ưu hoá lợi nhuận
4. **Blockchain Integration**: NFT hoá tài sản nông nghiệp để giao dịch
5. **Social Impact**: Kết nối với nông dân thực tế (Phase 2)

### 🏗️ Architecture Overview

```
Farm Service (Port 7016)
├── Location Management     # Quản lý vị trí địa lý
├── Land/Pool Management   # Quản lý đất/ao/chuồng
├── Crop/Livestock System  # Hệ thống cây trồng/vật nuôi
├── Weather Integration    # Tích hợp thời tiết thực
├── Market Analytics      # Phân tích thị trường
├── Harvest & Trading     # Thu hoạch và giao dịch
├── NFT Integration      # NFT hoá tài sản
└── Big Data Analytics   # Phân tích dữ liệu
```

### 🔗 Service Integration

- **Auth Service**: Xác thực người chơi
- **User Service**: Quản lý profile nông dân ảo
- **Storage Service**: Lưu trữ hình ảnh farm, crop
- **Wallet Service**: Quản lý tiền và giao dịch
- **P-Point Service**: Reward cho hoạt động farming
- **NFT Service**: NFT hoá land plots và rare crops
- **Blog Service**: Chia sẻ kinh nghiệm farming

### 📊 Key Features

1. **🗺️ Interactive Vietnam Map**
   - 63 tỉnh thành với data thực tế
   - Phân vùng sinh thái (đồng bằng, miền núi, ven biển)
   - Real-time weather integration

2. **🌱 Farming Systems**
   - Trồng trọt (lúa, rau, cây ăn quả)
   - Thuỷ sản (tôm, cá, thuỷ hải sản)
   - Chăn nuôi (gà, vịt, heo, bò)

3. **💰 Economic Model**
   - Dynamic pricing based on supply/demand
   - Seasonal variations
   - Export opportunities

4. **🎮 Gamification**
   - Leveling system
   - Achievements
   - Leaderboards
   - Seasonal events

### 📁 Documentation Structure

```
docs/13-farm-service/
├── README.md                     # This file
├── SUMMARY.md                    # Executive summary
├── vietnam-regions-analysis.md   # Phân tích vùng miền VN
├── database-design.md           # Database schema design
├── api-specification.md         # API endpoints
├── game-mechanics.md           # Game rules & mechanics
├── economic-model.md           # Pricing & profit calculations
├── integration-guide.md        # Service integrations
├── blockchain-strategy.md      # NFT & blockchain integration
├── bigdata-analytics.md       # Data analysis strategy
└── implementation-plan.md     # Development roadmap
```

### 🚀 Quick Start

```bash
# Service port
PORT=7016

# Database
DATABASE_NAME=farmdb

# External APIs
WEATHER_API=OpenWeatherMap
MARKET_API=Custom Market Data
MAP_API=Google Maps / Mapbox
```

### 📈 Business Model

1. **Land Rental**: Thuê đất/ao/chuồng theo thời gian
2. **Premium Features**: Công cụ phân tích cao cấp
3. **NFT Trading**: Phí giao dịch NFT
4. **Seasonal Passes**: Event và content độc quyền
5. **Educational Content**: Khoá học farming chuyên sâu

### 🎯 Target Users

- **Casual Gamers**: Thích game farming nhẹ nhàng
- **Investment Enthusiasts**: Quan tâm ROI và profit
- **Educational**: Học sinh, sinh viên ngành nông nghiệp
- **Crypto Investors**: NFT và blockchain enthusiasts
- **Rural Connection**: Người thành phố muốn kết nối nông thôn