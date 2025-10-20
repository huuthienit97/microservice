/**
 * Centralized Swagger docs for Folders routes (moved from folders.routes.ts)
 */

/**
 * @swagger
 * /api/folders:
 *   post:
 *     summary: Create new hierarchical folder
 *     description: |
 *       Create a new folder trong hierarchical structure với features:
 *       - **10-level deep hierarchy**: Support nested folders up to 10 levels
 *       - **Auto path generation**: Tự động tạo full path từ parent folders
 *       - **Name validation**: Prevent duplicate names in same parent
 *       - **Organizational structure**: Perfect for document management
 *       - **Metadata support**: Optional descriptions và colors
 *     tags: [Folders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FolderCreateRequest'
 *           examples:
 *             root_folder:
 *               summary: Create root folder
 *               value:
 *                 name: "Projects"
 *             nested_folder:
 *               summary: Create nested folder
 *               value:
 *                 name: "Web Development"
 *                 parentId: "cm123456789projects"
 *     responses:
 *       201:
 *         description: Folder created successfully
 */

/**
 * @swagger
 * /api/folders:
 *   get:
 *     summary: List user's folders with hierarchy navigation
 *     description: |
 *       Retrieve a paginated list of user's folders với hierarchical navigation:
 *       - **Hierarchical browsing**: Navigate through 10-level deep folder structure
 *       - **Parent-child filtering**: Get folders in specific parent or root level
 *       - **Real-time statistics**: File count, folder count, total size per folder
 *       - **Sorting options**: Multiple sort fields (name, date, size)
 *       - **Pagination support**: Efficient handling of large folder collections
 *       - **Path information**: Full folder paths for navigation
 *     tags: [Folders]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: parentId
 *         in: query
 *         description: Filter folders by parent ID (empty for root folders)
 *         schema:
 *           type: string
 *           example: "cm123456789parent"
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         schema:
 *           type: string
 *           enum: [name, createdAt, updatedAt, fileCount, totalSize]
 *           default: name
 *           example: "name"
 *       - name: sortOrder
 *         in: query
 *         description: Sort direction
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *           example: "asc"
 *       - name: includeStats
 *         in: query
 *         description: Include file/folder statistics
 *         schema:
 *           type: boolean
 *           default: true
 *           example: true
 *     responses:
 *       200:
 *         description: Folders retrieved successfully
 */

/**
 * @swagger
 * /api/folders/{folderId}:
 *   put:
 *     summary: Update folder properties
 *     description: |
 *       Update folder information và metadata với features:
 *       - **Name updates**: Change folder name with duplicate validation
 *       - **Path regeneration**: Auto-update full path when name changes
 *       - **Metadata updates**: Description, color, và other properties
 *       - **Hierarchy preservation**: Maintain parent-child relationships
 *       - **Validation checks**: Prevent invalid folder names và conflicts
 *       - **Statistics update**: Refresh folder statistics after changes
 *     tags: [Folders]
 *     parameters:
 *       - $ref: '#/components/parameters/FolderId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FolderUpdateRequest'
 *     responses:
 *       200:
 *         description: Folder updated successfully
 */

/**
 * @swagger
 * /api/folders/{folderId}:
 *   delete:
 *     summary: Soft delete folder with cascade
 *     description: |
 *       Soft delete a folder và all its contents với advanced features:
 *       - **Cascade deletion**: Recursively delete all subfolders và files
 *       - **Soft delete mechanism**: Move to deleted folder for recovery
 *       - **Storage quota update**: Free up quota space for user
 *       - **Share invalidation**: Disable all associated shares
 *       - **Statistics recalculation**: Update parent folder statistics
 *       - **Hierarchy maintenance**: Preserve folder structure relationships
 *       - **Recovery capability**: Admin can restore deleted folders
 *     tags: [Folders]
 *     parameters:
 *       - $ref: '#/components/parameters/FolderId'
 *     responses:
 *       200:
 *         description: Folder deleted successfully
 */

/**
 * @swagger
 * /api/folders/{folderId}/breadcrumb:
 *   get:
 *     summary: Get folder breadcrumb navigation path
 *     description: |
 *       Generate breadcrumb navigation path từ root to target folder
 *     tags: [Folders]
 *     parameters:
 *       - $ref: '#/components/parameters/FolderId'
 *     responses:
 *       200:
 *         description: Breadcrumb path retrieved successfully
 */

/**
 * @swagger
 * /api/folders/{folderId}/shares:
 *   get:
 *     summary: Get all shares for a specific folder
 *     description: Retrieve all active shares for a folder
 *     tags: [Folders]
 *     parameters:
 *       - $ref: '#/components/parameters/FolderId'
 *     responses:
 *       200:
 *         description: Folder shares retrieved successfully
 */


