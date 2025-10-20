/**
 * Challenge Image Routes Swagger Documentation
 * API documentation for challenge image upload endpoints
 */

/**
 * @swagger
 * tags:
 *   - name: Challenges - Images
 *     description: Challenge banner and thumbnail image management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     ImageUploadResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             bannerImageUrl:
 *               type: string
 *               example: "https://storage-service.com/files/banner-challenge-123-1234567890.jpg"
 *             fileId:
 *               type: string
 *               example: "file_abc123def456"
 *             message:
 *               type: string
 *               example: "Banner image uploaded and challenge updated successfully"
 *         message:
 *           type: string
 *           example: "Banner image uploaded successfully"
 *         timestamp:
 *           type: string
 *           format: date-time
 *           example: "2024-01-15T10:30:00.000Z"
 *
 *     ImageDeleteResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           properties:
 *             message:
 *               type: string
 *               example: "Banner image removed successfully"
 *         message:
 *           type: string
 *           example: "Banner image removed successfully"
 *         timestamp:
 *           type: string
 *           format: date-time
 *           example: "2024-01-15T10:30:00.000Z"
 *
 *     ImageError:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: object
 *           properties:
 *             code:
 *               type: string
 *               example: "NO_FILE_PROVIDED"
 *             message:
 *               type: string
 *               example: "No banner image file was provided"
 *         timestamp:
 *           type: string
 *           format: date-time
 *           example: "2024-01-15T10:30:00.000Z"
 *
 */
