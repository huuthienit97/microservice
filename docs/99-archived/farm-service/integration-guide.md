# 🔗 Farm Service Integration Guide

## 🏗️ Service Dependencies

### Required Service Integrations

```mermaid
graph TB
    FS[Farm Service<br/>Port 7016] --> AS[Auth Service<br/>Port 7001]
    FS --> US[User Service<br/>Port 7002]
    FS --> WS[Wallet Service<br/>Port 7015]
    FS --> SS[Storage Service<br/>Port 7003]
    FS --> PS[P-Point Service<br/>Port 7009]
    FS --> NS[NFT Service<br/>Port 7010]
    FS --> BS[Blog Service<br/>Port 7004]
    
    style FS fill:#f9f,stroke:#333,stroke-width:4px
```

## 🔐 Auth Service Integration

### Authentication Flow
```typescript
// farm-service/src/middleware/auth.middleware.ts
import { verifyToken } from '@services/auth-service-client';

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    const decoded = await verifyToken(token);
    
    // Get user farm profile
    const farmProfile = await getUserFarm(decoded.userId);
    req.user = { ...decoded, farmId: farmProfile?.id };
    
    next();
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' });
  }
};
```

### Session Management
```typescript
// Validate user sessions
const validateSession = async (userId: string): Promise<boolean> => {
  const response = await authServiceClient.get(`/sessions/${userId}`);
  return response.data.isActive;
};
```

## 👤 User Service Integration

### User Profile Extension
```typescript
// Extend user profile with farm data
interface FarmUserProfile extends UserProfile {
  farmData: {
    level: number;
    experience: number;
    achievements: string[];
    totalRevenue: number;
    joinedAt: Date;
  };
}

// Sync farm achievements to user profile
const syncAchievements = async (userId: string, achievements: string[]) => {
  await userServiceClient.put(`/profiles/${userId}`, {
    metadata: {
      farm_achievements: achievements,
      farm_level: farmLevel
    }
  });
};
```

### Permission Checking
```typescript
// Check if user has premium features
const checkPremiumAccess = async (userId: string): Promise<boolean> => {
  const permissions = await userServiceClient.get(`/${userId}/permissions`);
  return permissions.data.includes('farm.premium_features');
};
```

## 💰 Wallet Service Integration

### Payment Processing
```typescript
// Process land rental payment
const processLandRental = async (rentalData: LandRental) => {
  const payment = await walletServiceClient.post('/transactions', {
    userId: rentalData.userId,
    amount: rentalData.totalCost,
    currency: 'VND',
    type: 'land_rental',
    metadata: {
      landPlotId: rentalData.landPlotId,
      rentalPeriod: rentalData.months,
      farmServiceRef: rentalData.id
    }
  });
  
  if (payment.data.status === 'completed') {
    await confirmRental(rentalData.id);
  }
  
  return payment.data;
};
```

### Revenue Distribution
```typescript
// Distribute harvest revenue to user wallet
const distributeHarvestRevenue = async (saleData: SaleTransaction) => {
  const deposit = await walletServiceClient.post('/deposits', {
    userId: saleData.userId,
    amount: saleData.netRevenue,
    currency: 'VND',
    source: 'farm_harvest',
    reference: `harvest_${saleData.harvestId}`
  });
  
  // Update farm statistics
  await updateFarmRevenue(saleData.userId, saleData.netRevenue);
  
  return deposit.data;
};
```

### Subscription Management
```typescript
// Handle premium subscription
const managePremiumSubscription = async (userId: string, plan: string) => {
  const subscription = await walletServiceClient.post('/subscriptions', {
    userId,
    service: 'farm_service',
    plan,
    amount: SUBSCRIPTION_PRICES[plan],
    frequency: 'monthly'
  });
  
  // Grant premium permissions
  if (subscription.data.status === 'active') {
    await grantPremiumFeatures(userId);
  }
};
```

## 📁 Storage Service Integration

### Farm Media Storage
```typescript
// Upload farm images
const uploadFarmImages = async (userId: string, images: File[]) => {
  const uploads = await Promise.all(
    images.map(image => 
      storageServiceClient.post('/files/upload', {
        file: image,
        folder: `farms/${userId}`,
        tags: ['farm', 'user_content']
      })
    )
  );
  
  return uploads.map(u => u.data.fileUrl);
};
```

### Harvest Documentation
```typescript
// Store harvest certificates
const storeHarvestCertificate = async (harvestData: HarvestRecord) => {
  const certificate = generateHarvestCertificate(harvestData);
  
  const stored = await storageServiceClient.post('/files/upload', {
    content: certificate,
    filename: `harvest_${harvestData.id}.pdf`,
    folder: `harvests/${harvestData.userId}`,
    metadata: {
      harvestId: harvestData.id,
      cropType: harvestData.cropType,
      quality: harvestData.qualityGrade
    }
  });
  
  return stored.data.fileUrl;
};
```

## 🎮 P-Point Service Integration

### Reward Distribution
```typescript
// Award points for farming activities
const awardFarmingPoints = async (userId: string, activity: FarmActivity) => {
  const pointsConfig = {
    plant_crop: 10,
    harvest: 50,
    complete_task: 20,
    level_up: 100,
    perfect_harvest: 200
  };
  
  const points = pointsConfig[activity.type] || 0;
  
  if (points > 0) {
    await ppointServiceClient.post('/points/award', {
      userId,
      points,
      source: 'farm_service',
      activity: activity.type,
      metadata: activity.details
    });
  }
};
```

### Daily Tasks Integration
```typescript
// Create farming daily tasks
const createFarmingTasks = async () => {
  const tasks = [
    {
      code: 'FARM_WATER_CROPS',
      name: 'Water 50 crops',
      points: 20,
      category: 'farming',
      requirements: { action: 'water', count: 50 }
    },
    {
      code: 'FARM_HARVEST',
      name: 'Harvest any crop',
      points: 50,
      category: 'farming',
      requirements: { action: 'harvest', count: 1 }
    }
  ];
  
  for (const task of tasks) {
    await ppointServiceClient.post('/tasks/admin/create', task);
  }
};
```

## 🎨 NFT Service Integration

### Land Plot NFT Minting
```typescript
// Mint land plot as NFT
const mintLandNFT = async (landPlot: LandPlot, owner: string) => {
  const metadata = {
    name: `${landPlot.province} Farm Plot #${landPlot.code}`,
    description: `${landPlot.area_m2}m² of fertile land`,
    image: landPlot.imageUrl,
    attributes: [
      { trait_type: "Location", value: landPlot.province },
      { trait_type: "Area", value: `${landPlot.area_m2}m²` },
      { trait_type: "Soil Quality", value: landPlot.soilQuality },
      { trait_type: "Water Access", value: landPlot.waterSource }
    ]
  };
  
  const nft = await nftServiceClient.post('/nfts/mint', {
    owner,
    collection: 'farm_land_plots',
    metadata,
    royalty: 2.5
  });
  
  // Link NFT to land plot
  await linkNFTToLandPlot(landPlot.id, nft.data.tokenId);
  
  return nft.data;
};
```

### Rare Crop NFTs
```typescript
// Mint rare harvest as NFT
const mintRareCropNFT = async (harvest: HarvestRecord) => {
  if (harvest.qualityGrade === 'A+' && harvest.yield > EXCEPTIONAL_THRESHOLD) {
    const nft = await nftServiceClient.post('/nfts/mint', {
      owner: harvest.userId,
      collection: 'legendary_harvests',
      metadata: {
        name: `Legendary ${harvest.cropName}`,
        description: `Exceptional harvest of ${harvest.yield}kg`,
        attributes: [
          { trait_type: "Crop", value: harvest.cropName },
          { trait_type: "Yield", value: harvest.yield },
          { trait_type: "Quality", value: harvest.qualityGrade },
          { trait_type: "Date", value: harvest.harvestDate }
        ]
      }
    });
    
    return nft.data;
  }
};
```

## 📝 Blog Service Integration

### Farming Guides
```typescript
// Publish farming guide to blog
const publishFarmingGuide = async (guide: FarmingGuide) => {
  const blog = await blogServiceClient.post('/blogs', {
    title: guide.title,
    content: guide.content,
    category: 'farming_guides',
    tags: ['farming', guide.cropType, guide.region],
    author: guide.authorId,
    metadata: {
      cropType: guide.cropType,
      difficulty: guide.difficulty,
      estimatedROI: guide.roi
    }
  });
  
  // Link to farm service
  await linkGuideToFarmService(blog.data.id, guide);
  
  return blog.data;
};
```

### Success Stories
```typescript
// Share harvest success story
const shareSuccessStory = async (userId: string, harvestId: string) => {
  const harvest = await getHarvestDetails(harvestId);
  const farmData = await getUserFarmData(userId);
  
  const story = {
    title: `From Seed to Success: ${harvest.cropName} Journey`,
    content: generateSuccessStory(harvest, farmData),
    category: 'success_stories',
    tags: ['farming', 'success', harvest.cropName],
    images: harvest.images,
    metadata: {
      profit: harvest.profit,
      roi: harvest.roi,
      growthTime: harvest.growthDays
    }
  };
  
  return await blogServiceClient.post('/blogs', story);
};
```

## 🔄 Event System Integration

### Cross-Service Events
```typescript
// Event emitter for farm activities
class FarmEventEmitter extends EventEmitter {
  emitHarvest(data: HarvestEvent) {
    this.emit('farm:harvest', {
      service: 'farm_service',
      userId: data.userId,
      data: {
        cropType: data.cropType,
        yield: data.yield,
        revenue: data.revenue
      }
    });
  }
  
  emitLevelUp(data: LevelUpEvent) {
    this.emit('farm:levelup', {
      service: 'farm_service',
      userId: data.userId,
      data: {
        newLevel: data.level,
        rewards: data.rewards
      }
    });
  }
}

// Listen to wallet events
walletEventListener.on('payment:completed', async (event) => {
  if (event.metadata?.service === 'farm_service') {
    await handlePaymentCompleted(event);
  }
});
```

## 📊 Analytics Integration

### Unified Analytics
```typescript
// Send farm analytics to central system
const trackFarmMetrics = async (userId: string, metrics: FarmMetrics) => {
  await analyticsService.track({
    userId,
    service: 'farm_service',
    event: 'daily_farm_metrics',
    properties: {
      revenue: metrics.dailyRevenue,
      expenses: metrics.dailyExpenses,
      cropsPlanted: metrics.cropsPlanted,
      cropsHarvested: metrics.cropsHarvested,
      playtime: metrics.playtimeMinutes
    }
  });
};
```

## 🚀 Performance Optimization

### Service Communication
```typescript
// Batch API calls for efficiency
const batchServiceCalls = async (operations: ServiceOperation[]) => {
  const grouped = operations.reduce((acc, op) => {
    if (!acc[op.service]) acc[op.service] = [];
    acc[op.service].push(op);
    return acc;
  }, {});
  
  const results = await Promise.all(
    Object.entries(grouped).map(([service, ops]) =>
      serviceClients[service].post('/batch', { operations: ops })
    )
  );
  
  return results.flat();
};
```

### Caching Strategy
```typescript
// Cache frequently accessed data
const cacheManager = {
  userFarms: new LRUCache({ max: 10000, ttl: 300000 }), // 5 min
  cropPrices: new LRUCache({ max: 1000, ttl: 3600000 }), // 1 hour
  weatherData: new LRUCache({ max: 1000, ttl: 1800000 }) // 30 min
};
```

## 🔐 Security Considerations

### Service-to-Service Auth
```typescript
// Internal service authentication
const serviceAuth = {
  generateToken: () => {
    return jwt.sign(
      { service: 'farm_service', version: '1.0' },
      process.env.INTERNAL_SERVICE_SECRET,
      { expiresIn: '1h' }
    );
  },
  
  headers: () => ({
    'X-Service-Auth': serviceAuth.generateToken(),
    'X-Service-Name': 'farm_service'
  })
};
```