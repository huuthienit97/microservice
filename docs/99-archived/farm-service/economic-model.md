# 💰 Farm Service Economic Model

## 📊 Revenue Model Overview

### 1. **Primary Revenue Streams**

```javascript
const revenueStreams = {
  landRental: {
    description: "Phí thuê đất/ao/chuồng",
    percentage: "40%",
    model: "Subscription based"
  },
  transactionFees: {
    description: "Phí giao dịch marketplace",
    percentage: "25%",
    rate: "2-5% per transaction"
  },
  premiumFeatures: {
    description: "Tính năng cao cấp",
    percentage: "20%",
    items: ["Analytics", "Auto-farming", "Weather insurance"]
  },
  virtualGoods: {
    description: "Items và boosts",
    percentage: "10%",
    items: ["Seeds", "Fertilizers", "Time skips"]
  },
  nftTrading: {
    description: "NFT marketplace fees",
    percentage: "5%",
    rate: "2.5% per trade"
  }
};
```

## 🌾 Farming Economics

### Crop Profitability Model

#### Example: Rice (Lúa ST25)
```javascript
const riceST25Economics = {
  // Input costs (per 1000m²)
  costs: {
    landRental: 300000,        // 6 months
    seeds: 150000,             // 25kg @ 6000/kg
    fertilizer: 400000,        // Organic + chemical
    pesticide: 200000,         // Preventive + treatment
    water: 100000,             // Irrigation
    labor: 0,                  // Player does work
    total: 1150000
  },
  
  // Output
  yield: {
    average: 700,              // kg per 1000m²
    quality: {
      gradeA: 0.6,            // 60% grade A
      gradeB: 0.3,            // 30% grade B  
      gradeC: 0.1             // 10% grade C
    }
  },
  
  // Revenue
  revenue: {
    gradeA: 420 * 28000,      // 420kg @ 28,000/kg = 11,760,000
    gradeB: 210 * 25000,      // 210kg @ 25,000/kg = 5,250,000
    gradeC: 70 * 20000,       // 70kg @ 20,000/kg = 1,400,000
    total: 18410000
  },
  
  // Profit
  profit: {
    gross: 18410000 - 1150000, // 17,260,000 VND
    margin: 93.75,              // %
    roi: 1500,                  // % (15x return)
    timeToProfit: 100           // days
  }
};
```

### Vegetable Economics (Fast turnover)
```javascript
const vegetableEconomics = {
  lettuce: {
    growthTime: 45,      // days
    costPerCycle: 500000,
    revenuePerCycle: 1200000,
    profitPerCycle: 700000,
    annualCycles: 8,
    annualProfit: 5600000
  },
  tomato: {
    growthTime: 90,
    costPerCycle: 800000,
    revenuePerCycle: 2500000,
    profitPerCycle: 1700000,
    annualCycles: 4,
    annualProfit: 6800000
  }
};
```

### Premium Fruits (High value)
```javascript
const fruitEconomics = {
  dragon_fruit: {
    initialInvestment: 5000000,  // Seedlings + setup
    timeToFirstHarvest: 365,     // days
    annualYield: 15000,          // kg/ha
    pricePerKg: 35000,
    annualRevenue: 525000000,    // Per hectare
    breakEvenYear: 2
  },
  durian: {
    initialInvestment: 20000000,
    timeToFirstHarvest: 2555,    // 7 years
    annualYield: 3000,           // kg/ha after maturity
    pricePerKg: 150000,
    annualRevenue: 450000000,
    breakEvenYear: 8
  }
};
```

## 🐄 Livestock Economics

### Poultry Model
```javascript
const poultryEconomics = {
  layingHens: {
    // Per 100 birds
    initialCost: {
      chicks: 1000000,           // 100 @ 10,000
      housing: 2000000,          // One-time
      equipment: 500000
    },
    monthlyCosts: {
      feed: 600000,              // 3kg/bird/month
      utilities: 100000,
      healthcare: 50000
    },
    monthlyRevenue: {
      eggs: 2400000,             // 2400 eggs @ 1000/egg
      manure: 100000
    },
    monthlyProfit: 1650000,
    breakEvenMonth: 3
  }
};
```

### Aquaculture Model
```javascript
const shrimpEconomics = {
  // Per 1000m² pond
  vannamei: {
    stockingDensity: 100,        // shrimp/m²
    survivalRate: 0.8,           // 80%
    harvestSize: 20,             // grams
    growthPeriod: 90,            // days
    
    costs: {
      postLarvae: 1500000,       // 100,000 PL
      feed: 8000000,             // FCR 1.5
      electricity: 1500000,      // Aeration
      chemicals: 1000000,
      labor: 2000000
    },
    
    revenue: {
      yield: 1600,               // kg (80,000 * 20g)
      pricePerKg: 120000,
      total: 192000000
    },
    
    profit: {
      perCycle: 178000000,
      annualCycles: 3,
      annualProfit: 534000000
    }
  }
};
```

## 💎 Premium Features Pricing

### Subscription Tiers
```javascript
const subscriptionPlans = {
  basic: {
    price: 0,
    features: [
      "1 land plot",
      "Basic crops",
      "Manual farming",
      "Community support"
    ]
  },
  premium: {
    price: 99000,              // VND/month
    features: [
      "3 land plots",
      "All crops unlocked",
      "Auto-watering",
      "Weather forecast 7 days",
      "Priority support"
    ]
  },
  business: {
    price: 299000,             // VND/month
    features: [
      "10 land plots",
      "Advanced analytics",
      "Auto-everything",
      "API access",
      "Dedicated support"
    ]
  }
};
```

### Boost Items
```javascript
const boostItems = {
  timeSkips: {
    "1_hour": 5000,
    "6_hours": 25000,
    "1_day": 90000,
    "1_week": 500000
  },
  growthBoosts: {
    "10%_boost_24h": 20000,
    "25%_boost_24h": 45000,
    "50%_boost_24h": 80000
  },
  qualityBoosts: {
    "quality_insurance": 50000,  // Guarantees grade A
    "premium_fertilizer": 30000, // +20% quality chance
  }
};
```

## 📈 Market Dynamics

### Supply & Demand Algorithm
```javascript
function calculateMarketPrice(basePrice, supply, demand) {
  const supplyDemandRatio = demand / supply;
  let priceMultiplier = 1;
  
  if (supplyDemandRatio > 1.5) {
    priceMultiplier = 1.3;  // High demand
  } else if (supplyDemandRatio < 0.7) {
    priceMultiplier = 0.7;  // Oversupply
  } else {
    priceMultiplier = 0.7 + (supplyDemandRatio * 0.4);
  }
  
  // Add random variation ±5%
  const randomFactor = 0.95 + (Math.random() * 0.1);
  
  return basePrice * priceMultiplier * randomFactor;
}
```

### Seasonal Price Variations
```javascript
const seasonalPriceFactors = {
  rice: {
    spring: 1.0,    // Base price
    summer: 0.9,    // Harvest season
    autumn: 1.1,    // Lower supply
    winter: 1.2     // Lowest supply
  },
  vegetables: {
    spring: 0.8,    // High production
    summer: 1.2,    // Heat stress
    autumn: 0.9,    // Good conditions
    winter: 1.4     // Limited supply
  },
  tet_special: {
    normalDays: 1.0,
    tet_minus_30: 1.5,
    tet_minus_7: 2.0,
    tet_days: 2.5
  }
};
```

## 💸 Player Investment Strategy

### Beginner Strategy (Level 1-10)
```javascript
const beginnerStrategy = {
  startingCapital: 10000000,
  recommendations: [
    {
      investment: "Rice field 500m²",
      cost: 1000000,
      monthlyReturn: 2000000,
      risk: "Low"
    },
    {
      investment: "Vegetable garden 200m²",
      cost: 500000,
      monthlyReturn: 800000,
      risk: "Low"
    }
  ],
  monthlyIncome: 2800000,
  breakEven: "1 month"
};
```

### Intermediate Strategy (Level 10-30)
```javascript
const intermediateStrategy = {
  capital: 50000000,
  portfolio: [
    { type: "Rice", allocation: "30%", return: "15%/month" },
    { type: "Vegetables", allocation: "20%", return: "25%/month" },
    { type: "Poultry", allocation: "30%", return: "20%/month" },
    { type: "Fish pond", allocation: "20%", return: "18%/month" }
  ],
  monthlyIncome: 10000000,
  reinvestmentRate: "50%"
};
```

### Advanced Strategy (Level 30+)
```javascript
const advancedStrategy = {
  capital: 500000000,
  focus: "Specialization + Scale",
  options: [
    {
      name: "Shrimp Empire",
      investment: 400000000,
      monthlyReturn: 80000000,
      risk: "High",
      management: "Intensive"
    },
    {
      name: "Organic Premium",
      investment: 300000000,
      monthlyReturn: 45000000,
      risk: "Medium",
      management: "Moderate"
    }
  ]
};
```

## 🏦 Financial Metrics

### Key Performance Indicators
```javascript
const farmKPIs = {
  profitability: {
    grossMargin: "Revenue - Direct Costs",
    netMargin: "Gross Margin - Operating Costs",
    roi: "Net Profit / Total Investment * 100"
  },
  efficiency: {
    yieldPerM2: "Total Harvest / Land Area",
    revenuePerM2: "Total Revenue / Land Area",
    feedConversionRatio: "Feed Used / Weight Gained"
  },
  liquidity: {
    cashFlow: "Cash In - Cash Out",
    workingCapital: "Current Assets - Current Liabilities",
    quickRatio: "Liquid Assets / Current Liabilities"
  }
};
```

### Break-even Analysis
```javascript
function calculateBreakeven(fixedCosts, variablePerUnit, pricePerUnit) {
  const contributionMargin = pricePerUnit - variablePerUnit;
  const breakEvenUnits = fixedCosts / contributionMargin;
  const breakEvenRevenue = breakEvenUnits * pricePerUnit;
  
  return {
    units: Math.ceil(breakEvenUnits),
    revenue: breakEvenRevenue,
    timeToBreakeven: breakEvenUnits / dailyProduction
  };
}
```

## 💹 Economic Balance

### Inflation Control
```javascript
const economicBalance = {
  moneySinks: [
    "Land rental fees",
    "Transaction fees",
    "Maintenance costs",
    "Disease treatments",
    "Premium features"
  ],
  moneyFaucets: [
    "Crop sales",
    "Livestock products",
    "Daily rewards",
    "Achievement bonuses",
    "Referral rewards"
  ],
  targetInflation: "5-10% annually",
  priceAdjustment: "Monthly based on economy metrics"
};
```

### Player Wealth Distribution
```javascript
const wealthTiers = {
  beginner: {
    range: "0-10M VND",
    percentage: "40%",
    focus: "Learning & small profits"
  },
  intermediate: {
    range: "10M-100M VND",
    percentage: "35%",
    focus: "Scaling & optimization"
  },
  advanced: {
    range: "100M-1B VND",
    percentage: "20%",
    focus: "Market manipulation & NFTs"
  },
  whale: {
    range: "1B+ VND",
    percentage: "5%",
    focus: "Collection & prestige"
  }
};
```

## 📊 Projected Platform Revenue

### Year 1 Projections
```javascript
const year1Projections = {
  users: {
    month1: 10000,
    month6: 100000,
    month12: 500000
  },
  revenue: {
    subscriptions: 2970000000,    // 30k users @ 99k/month
    transactions: 1500000000,      // 3% of 50B GMV
    virtualGoods: 800000000,
    total: 5270000000              // 5.27 billion VND
  },
  costs: {
    development: 1000000000,
    marketing: 800000000,
    operations: 500000000,
    total: 2300000000
  },
  netProfit: 2970000000,           // 56% margin
  monthlyARPU: 87833                // VND per user
};
```