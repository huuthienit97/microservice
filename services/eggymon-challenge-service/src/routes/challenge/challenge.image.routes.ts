import { Router } from 'express';
import { imageUploadController } from '../../controllers/challenge/image-upload.controller';

const router = Router();

/**
 * Challenge Image Upload Routes
 * Handles banner and thumbnail image uploads for challenges
 * Base path: /api/v1/challenges
 */

// ==============================
// IMAGE UPLOAD ROUTES
// Authentication Required
// ==============================

/**
 * @swagger
 * /api/v1/challenges/{id}/upload-banner:
 *   post:
 *     tags: [Challenges - Images]
 *     summary: Upload banner image for a challenge
 *     description: Upload a banner image file for the specified challenge. The old banner image will be automatically deleted if it exists.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID (CUID format)
 *         example: "cjld2cjxh0000qzrmn831i7rn"
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - bannerImage
 *             properties:
 *               bannerImage:
 *                 type: string
 *                 format: binary
 *                 description: Banner image file (JPEG, PNG, GIF, WebP) - Max 5MB
 *     responses:
 *       200:
 *         description: Banner image uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     bannerImageUrl:
 *                       type: string
 *                       example: "https://storage-service.com/files/banner-123.jpg"
 *                     fileId:
 *                       type: string
 *                       example: "file_123"
 *                     message:
 *                       type: string
 *                       example: "Banner image uploaded and challenge updated successfully"
 *                 message:
 *                   type: string
 *                   example: "Banner image uploaded successfully"
 *       400:
 *         description: Bad request - Invalid file or challenge not found
 *       401:
 *         description: Unauthorized - Missing or invalid authentication token
 *       413:
 *         description: File too large - Banner image exceeds 5MB limit
 *       500:
 *         description: Internal server error
 */
router.post('/:id/upload-banner',
  imageUploadController.getBannerUploadMiddleware(),
  imageUploadController.uploadBanner
);

/**
 * @swagger
 * /api/v1/challenges/{id}/upload-thumbnail:
 *   post:
 *     tags: [Challenges - Images]
 *     summary: Upload thumbnail image for a challenge
 *     description: Upload a thumbnail image file for the specified challenge. The old thumbnail image will be automatically deleted if it exists.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID (CUID format)
 *         example: "cjld2cjxh0000qzrmn831i7rn"
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - thumbnailImage
 *             properties:
 *               thumbnailImage:
 *                 type: string
 *                 format: binary
 *                 description: Thumbnail image file (JPEG, PNG, GIF, WebP) - Max 2MB
 *     responses:
 *       200:
 *         description: Thumbnail image uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     thumbnailUrl:
 *                       type: string
 *                       example: "https://storage-service.com/files/thumbnail-123.jpg"
 *                     fileId:
 *                       type: string
 *                       example: "file_456"
 *                     message:
 *                       type: string
 *                       example: "Thumbnail image uploaded and challenge updated successfully"
 *                 message:
 *                   type: string
 *                   example: "Thumbnail image uploaded successfully"
 *       400:
 *         description: Bad request - Invalid file or challenge not found
 *       401:
 *         description: Unauthorized - Missing or invalid authentication token
 *       413:
 *         description: File too large - Thumbnail image exceeds 2MB limit
 *       500:
 *         description: Internal server error
 */
router.post('/:id/upload-thumbnail',
  imageUploadController.getThumbnailUploadMiddleware(),
  imageUploadController.uploadThumbnail
);

/**
 * @swagger
 * /api/v1/challenges/{id}/banner:
 *   delete:
 *     tags: [Challenges - Images]
 *     summary: Delete banner image from a challenge
 *     description: Remove the banner image from the specified challenge. The image file will be permanently deleted from storage.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID (CUID format)
 *         example: "cjld2cjxh0000qzrmn831i7rn"
 *     responses:
 *       200:
 *         description: Banner image deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Banner image removed successfully"
 *                 message:
 *                   type: string
 *                   example: "Banner image removed successfully"
 *       400:
 *         description: Bad request - Challenge not found
 *       401:
 *         description: Unauthorized - Missing or invalid authentication token
 *       500:
 *         description: Internal server error
 */
router.delete('/:id/banner', imageUploadController.deleteBanner);

/**
 * @swagger
 * /api/v1/challenges/{id}/thumbnail:
 *   delete:
 *     tags: [Challenges - Images]
 *     summary: Delete thumbnail image from a challenge
 *     description: Remove the thumbnail image from the specified challenge. The image file will be permanently deleted from storage.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Challenge ID (CUID format)
 *         example: "cjld2cjxh0000qzrmn831i7rn"
 *     responses:
 *       200:
 *         description: Thumbnail image deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Thumbnail image removed successfully"
 *                 message:
 *                   type: string
 *                   example: "Thumbnail image removed successfully"
 *       400:
 *         description: Bad request - Challenge not found
 *       401:
 *         description: Unauthorized - Missing or invalid authentication token
 *       500:
 *         description: Internal server error
 */
router.delete('/:id/thumbnail', imageUploadController.deleteThumbnail);

export default router;
