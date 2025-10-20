import config from '../../config';
import { QuotaInfo } from '../../types/storage.types';
import { prisma } from '../../utils/prisma';

export class QuotaService {
  constructor() {
    // Use shared prisma instance
  }

  async getUserQuota(userId: string): Promise<QuotaInfo> {
    let quota = await (prisma as any).storageQuota.findUnique({ where: { userId } });
    if (!quota) {
      quota = await (prisma as any).storageQuota.create({
        data: { userId, totalQuota: config.defaultUserQuota, usedQuota: 0 },
      });
    }
    const totalQuota = Number(quota.totalQuota);
    const usedQuota = Number(quota.usedQuota);
    const availableQuota = totalQuota - usedQuota;
    const usagePercent = totalQuota > 0 ? (usedQuota / totalQuota) * 100 : 0;
    return {
      userId,
      totalQuota,
      usedQuota,
      availableQuota,
      usagePercent,
      warningThreshold: config.quotaWarningThreshold,
      isWarningTriggered: usagePercent >= config.quotaWarningThreshold * 100,
    };
  }

  async updateUserQuota(userId: string, additionalBytes: number): Promise<void> {
    await (prisma as any).storageQuota.upsert({
      where: { userId },
      update: {
        usedQuota: { increment: additionalBytes },
        lastCalculated: new Date(),
        updatedAt: new Date(),
      },
      create: {
        userId,
        totalQuota: config.defaultUserQuota,
        usedQuota: additionalBytes,
        lastCalculated: new Date(),
      },
    });
  }

  /**
   * Recalculate user quota from actual files in database
   * This method should be used when quota gets out of sync
   */
  async recalculateUserQuota(userId: string): Promise<QuotaInfo> {
    // Calculate actual used quota from all non-deleted files
    const filesResult = await (prisma as any).file.aggregate({
      where: {
        ownerId: userId,
        isDeleted: false
      },
      _sum: {
        fileSize: true
      }
    });

    const actualUsedQuota = Number(filesResult._sum.fileSize || 0);

    // Update quota record with correct used quota
    await (prisma as any).storageQuota.upsert({
      where: { userId },
      update: {
        usedQuota: actualUsedQuota,
        lastCalculated: new Date(),
        updatedAt: new Date(),
      },
      create: {
        userId,
        totalQuota: config.defaultUserQuota,
        usedQuota: actualUsedQuota,
        lastCalculated: new Date(),
      },
    });

    // Return updated quota info
    return this.getUserQuota(userId);
  }
}


