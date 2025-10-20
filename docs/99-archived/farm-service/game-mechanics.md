# 🎮 Farm Service Game Mechanics

## 🎯 Core Gameplay Loop

### 1. **Start → Choose Location → Rent Land → Plant/Raise → Maintain → Harvest → Sell → Profit → Expand**

```mermaid
graph LR
    A[Start Farm] --> B[Choose Province]
    B --> C[Rent Land/Pond/Barn]
    C --> D[Plant Crops/Stock Animals]
    D --> E[Daily Care]
    E --> F[Deal with Events]
    F --> G[Harvest]
    G --> H[Sell at Market]
    H --> I[Earn Profit]
    I --> J[Level Up & Expand]
    J --> C
```

## 🎚️ Progression System

### Player Levels
```javascript
const levelSystem = {
  levels: [
    { level: 1, name: "Nông dân mới", expRequired: 0, perks: ["Basic crops"] },
    { level: 5, name: "Nông dân chăm chỉ", expRequired: 1000, perks: ["Vegetables unlocked"] },
    { level: 10, name: "Chủ trang trại", expRequired: 5000, perks: ["Livestock unlocked"] },
    { level: 20, name: "Doanh nhân nông nghiệp", expRequired: 20000, perks: ["Premium crops"] },
    { level: 30, name: "Đại gia nông sản", expRequired: 50000, perks: ["Export trading"] },
    { level: 50, name: "Vua nông nghiệp", expRequired: 200000, perks: ["NFT minting"] }
  ]
};
```

### Experience Points (XP) Sources
- Planting crops: 10-50 XP
- Harvesting: 20-100 XP  
- Completing daily tasks: 50-200 XP
- First time achievements: 100-1000 XP
- Helping neighbors: 20-50 XP
- Trading on market: 30-80 XP

## 🌱 Farming Mechanics

### Crop Growth Stages
```javascript
const growthStages = {
  1: { name: "Hạt giống", duration: "10%", actions: ["water", "fertilize"] },
  2: { name: "Nảy mầm", duration: "20%", actions: ["water", "weed"] },
  3: { name: "Phát triển", duration: "40%", actions: ["water", "fertilize", "pesticide"] },
  4: { name: "Ra hoa", duration: "20%", actions: ["water", "pollinate"] },
  5: { name: "Chín", duration: "10%", actions: ["harvest"] }
};
```

### Care Actions & Effects
```javascript
const careActions = {
  water: {
    effect: "+10% growth speed",
    cost: 100,
    cooldown: "4 hours"
  },
  fertilize: {
    types: {
      organic: { effect: "+15% yield, +5% quality", cost: 500 },
      chemical: { effect: "+25% yield, -10% quality", cost: 300 },
      premium: { effect: "+30% yield, +10% quality", cost: 1000 }
    },
    cooldown: "24 hours"
  },
  pesticide: {
    preventive: { effect: "-50% disease chance", cost: 400 },
    treatment: { effect: "Cure disease", cost: 800 }
  }
};
```

### Crop Diseases & Pests
```javascript
const threats = {
  diseases: [
    { name: "Đạo ôn", probability: 0.15, damage: "-30% yield", weather: "humid" },
    { name: "Bệnh vàng lá", probability: 0.10, damage: "-20% yield", season: "rainy" }
  ],
  pests: [
    { name: "Sâu cuốn lá", probability: 0.20, damage: "-25% yield" },
    { name: "Rầy nâu", probability: 0.12, damage: "-35% yield", preventable: true }
  ]
};
```

## 🐄 Livestock Mechanics

### Growth & Production Cycles
```javascript
const livestockCycles = {
  chicken: {
    growth: "45 days",
    production: {
      eggs: { start: "day 120", frequency: "daily", quantity: "0.8-1" }
    },
    feedRequired: "150g/day",
    spaceRequired: "0.5m²"
  },
  pig: {
    growth: "180 days",
    targetWeight: "100kg",
    feedRequired: "2.5kg/day",
    spaceRequired: "2m²"
  },
  cow: {
    growth: "720 days",
    production: {
      milk: { start: "day 730", frequency: "daily", quantity: "15-25L" }
    },
    feedRequired: "15kg/day",
    spaceRequired: "10m²"
  },
  shrimp: {
    growth: "90 days",
    survivalRate: "70-90%",
    feedRequired: "3% body weight/day",
    waterQuality: "critical"
  }
};
```

### Animal Health System
```javascript
const healthSystem = {
  factors: {
    feeding: { impact: 40, optimal: "scheduled feeding" },
    hygiene: { impact: 30, optimal: "clean daily" },
    temperature: { impact: 20, optimal: "species specific" },
    density: { impact: 10, optimal: "proper spacing" }
  },
  diseases: [
    { name: "Cúm gia cầm", species: ["chicken", "duck"], mortality: "20%" },
    { name: "Dịch tả heo", species: ["pig"], mortality: "50%" }
  ],
  prevention: {
    vaccination: { effectiveness: "90%", cost: "5000/animal" },
    biosecurity: { effectiveness: "70%", cost: "infrastructure" }
  }
};
```

## 💰 Economic System

### Dynamic Pricing Model
```javascript
const pricingModel = {
  basePrice: "catalog price",
  modifiers: {
    quality: {
      A: 1.2,  // +20%
      B: 1.0,  // Base
      C: 0.8   // -20%
    },
    supply_demand: {
      high_demand: 1.3,
      normal: 1.0,
      oversupply: 0.7
    },
    seasonal: {
      in_season: 0.9,
      off_season: 1.4
    },
    events: {
      festival: 1.5,
      disaster: 2.0
    }
  }
};

// Example calculation
finalPrice = basePrice * quality * supply_demand * seasonal * events;
```

### Market Fluctuations
```javascript
const marketCycles = {
  daily: {
    variation: "±5%",
    peakHours: ["6-8 AM", "4-6 PM"]
  },
  weekly: {
    variation: "±10%",
    peakDays: ["Thursday", "Saturday", "Sunday"]
  },
  seasonal: {
    tet: "+50-100%",
    harvest_season: "-20-30%",
    offseason: "+30-50%"
  }
};
```

## 🎯 Task System

### Daily Tasks (Reset 00:00 daily)
```javascript
const dailyTasks = [
  {
    id: "water_crops",
    name: "Tưới nước 50 cây",
    requirement: { action: "water", count: 50 },
    rewards: { exp: 100, ppoints: 20 }
  },
  {
    id: "harvest_anything",
    name: "Thu hoạch bất kỳ",
    requirement: { action: "harvest", count: 1 },
    rewards: { exp: 150, ppoints: 30 }
  },
  {
    id: "feed_animals",
    name: "Cho 20 con vật ăn",
    requirement: { action: "feed", count: 20 },
    rewards: { exp: 120, ppoints: 25 }
  }
];
```

### Weekly Challenges
```javascript
const weeklyChallenges = [
  {
    id: "revenue_goal",
    name: "Doanh thu 10 triệu",
    requirement: { revenue: 10000000 },
    rewards: { exp: 1000, ppoints: 200, item: "premium_fertilizer_x5" }
  },
  {
    id: "perfect_harvest",
    name: "Thu hoạch 10 mẻ chất lượng A",
    requirement: { harvest_quality_A: 10 },
    rewards: { exp: 1500, ppoints: 300, title: "Nông dân xuất sắc" }
  }
];
```

### Achievements
```javascript
const achievements = {
  farming: [
    { name: "Vụ mùa đầu tiên", requirement: "First harvest", reward: 500 },
    { name: "Triệu phú lúa gạo", requirement: "Earn 1M from rice", reward: 1000 },
    { name: "Vua ST25", requirement: "Harvest 1000kg ST25", reward: 2000 }
  ],
  livestock: [
    { name: "Trang trại gà", requirement: "Raise 100 chickens", reward: 800 },
    { name: "Đại gia chăn nuôi", requirement: "Own 1000 animals", reward: 3000 }
  ],
  trading: [
    { name: "Thương gia", requirement: "Complete 100 trades", reward: 1500 },
    { name: "Xuất khẩu", requirement: "First export sale", reward: 2500 }
  ]
};
```

## 🌦️ Weather Effects

### Weather Impact Matrix
```javascript
const weatherEffects = {
  crops: {
    sunny: { growth: "+10%", water_need: "+20%" },
    rainy: { growth: "+5%", disease_risk: "+30%", no_watering: true },
    stormy: { damage: "10-30%", harvest_loss: "possible" },
    drought: { growth: "-20%", water_need: "+50%", fire_risk: "+10%" }
  },
  livestock: {
    hot: { feed_intake: "-10%", water_need: "+30%", heat_stress: true },
    cold: { feed_intake: "+20%", disease_risk: "+15%" },
    optimal: { production: "+10%", health: "+5%" }
  }
};
```

### Seasonal Events
```javascript
const seasonalEvents = [
  {
    name: "Tết Nguyên Đán",
    duration: "7 days",
    effects: {
      prices: "+50-100%",
      special_crops: ["Mai", "Đào", "Quất"],
      bonus_exp: 2.0
    }
  },
  {
    name: "Mùa mưa",
    duration: "3 months",
    effects: {
      rice_yield: "+20%",
      vegetable_disease: "+40%",
      no_drought: true
    }
  }
];
```

## 🏆 Competitive Features

### Leaderboards
```javascript
const leaderboardCategories = {
  profit: {
    daily: "Highest daily profit",
    weekly: "Highest weekly profit",
    allTime: "Total profit earned"
  },
  production: {
    crops: "Most crops harvested",
    livestock: "Most animals raised",
    quality: "Highest quality produce"
  },
  level: {
    experience: "Highest level",
    speed: "Fastest to level 50"
  }
};
```

### Cooperative Play
```javascript
const coopFeatures = {
  trading: {
    description: "Trade directly with other players",
    benefits: "Better prices, rare items"
  },
  contracts: {
    description: "Fulfill orders together",
    benefits: "Bonus rewards, exclusive items"
  },
  visits: {
    description: "Visit and help neighbor farms",
    benefits: "Friendship points, mutual bonuses"
  }
};
```

## 🎁 Reward System

### Login Streak Rewards
```javascript
const loginRewards = [
  { day: 1, reward: { ppoints: 10, water: 100 } },
  { day: 7, reward: { ppoints: 100, premium_seed: 5 } },
  { day: 30, reward: { ppoints: 500, land_discount: "20%" } },
  { day: 100, reward: { ppoints: 2000, exclusive_animal: "Golden Chicken" } }
];
```

### VIP System
```javascript
const vipTiers = {
  bronze: {
    requirement: "Spend 1M VND",
    benefits: ["5% discount", "+10% EXP", "Priority support"]
  },
  silver: {
    requirement: "Spend 5M VND",
    benefits: ["10% discount", "+20% EXP", "Exclusive crops"]
  },
  gold: {
    requirement: "Spend 20M VND",
    benefits: ["20% discount", "+50% EXP", "Free land rental"]
  }
};
```

## 🔄 Game Balance

### Economy Balance
- **Starting capital**: 10,000,000 VND
- **Average ROI**: 20-40% per season
- **Break-even**: 2-3 harvests
- **Profit optimization**: 50-80% with experience

### Time Investment
- **Casual play**: 15-30 minutes/day
- **Active play**: 1-2 hours/day
- **Hardcore**: 3+ hours/day
- **Offline progress**: Limited (50% efficiency)

### Difficulty Curve
1. **Tutorial (Level 1-5)**: Hand-holding, guaranteed success
2. **Early game (Level 5-20)**: Learning mechanics, some failures
3. **Mid game (Level 20-40)**: Resource management critical
4. **Late game (Level 40+)**: Optimization and competition