/**
 * Centralized Swagger docs for Files routes
 * Mirrors detailed docs from files.routes.ts.backup after refactor (B + A)
 */

/**
 * @swagger
 * tags:
 *   - name: Files
 *     description: File upload, download và management operations
 *   - name: Storage
 *     description: Storage quota & system analytics
 */

/**
 * @swagger
 * /api/files/upload:
 *   post:
 *     summary: Upload multiple files to storage
 *     description: |
 *       Upload one or multiple files với các tính năng:
 *       - **10GB quota check** per user
 *       - **File type detection** và validation
 *       - **Checksum generation** for integrity
 *       - **Automatic organization** in folder structure
 *       - **Support multiple file types**: images, documents, videos, audio
 *     tags: [Files]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             $ref: '#/components/schemas/FileUploadRequest'
 *           examples:
 *             single_file:
 *               summary: Upload single file
 *               value:
 *                 files: [binary_file_data]
 *             multiple_files_with_folder:
 *               summary: Upload multiple files to folder
 *               value:
 *                 files: [binary_file_1, binary_file_2]
 *                 folderId: "cm123456789folder"
 *     responses:
 *       201:
 *         description: |
 *           **Files uploaded successfully!**
 *           
 *           Các file đã được:
 *           - Stored in organized directory structure
 *           - Assigned unique identifiers
 *           - File type detected và validated
 *           - Checksum generated for integrity
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FileResponse'
 *             examples:
 *               success:
 *                 summary: Successful upload
 *                 value:
 *                   success: true
 *                   message: "2 files uploaded successfully"
 *                   data: 
 *                     - id: "cm123456789file1"
 *                       filename: "document.pdf"
 *                       originalName: "My Document.pdf"
 *                       fileSize: 1048576
 *                       fileType: "document"
 *                       mimeType: "application/pdf"
 *                       checksum: "sha256:abc123..."
 *                       uploadedAt: "2024-01-15T10:30:00.000Z"
 *                       downloadUrl: "/api/files/cm123456789file1/download"
 *                   timestamp: "2024-01-15T10:30:00.000Z"
 *       400:
 *         description: |
 *           **Bad Request - Upload Failed**
 *           
 *           Có thể do:
 *           - Invalid file type
 *           - File size exceeds limit
 *           - Missing required fields
 *           - Corrupted file data
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_file_type:
 *                 summary: Invalid file type
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_FILE_TYPE"
 *                     message: "File type .exe not allowed"
 *                   timestamp: "2024-01-15T10:30:00.000Z"
 *               quota_exceeded:
 *                 summary: Storage quota exceeded
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "QUOTA_EXCEEDED"
 *                     message: "Upload would exceed 10GB storage limit"
 *                   timestamp: "2024-01-15T10:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       413:
 *         description: File size too large (>100MB per file)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Rate limit exceeded (50 uploads per 15 minutes)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/files:
 *   get:
 *     summary: List user's files with filtering và pagination
 *     description: |
 *       Retrieve a paginated list of user's files với advanced filtering:
 *       - **Folder filtering**: Get files in specific folder
 *       - **File type filtering**: Filter by image, document, video, audio
 *       - **Search functionality**: Search by filename
 *       - **Sorting options**: Multiple sort fields và orders
 *       - **Pagination**: Efficient handling of large file collections
 *     tags: [Files]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - $ref: '#/components/parameters/Search'
 *       - $ref: '#/components/parameters/FileType'
 *       - name: folderId
 *         in: query
 *         description: Filter files by folder ID (empty for root folder)
 *         schema:
 *           type: string
 *           example: "cm123456789folder"
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         schema:
 *           type: string
 *           enum: [filename, fileSize, uploadedAt, fileType]
 *           default: uploadedAt
 *           example: "uploadedAt"
 *       - name: sortOrder
 *         in: query
 *         description: Sort direction
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *           example: "desc"
 *     responses:
 *       200:
 *         description: |
 *           **Files retrieved successfully!**
 *           
 *           Response includes:
 *           - Paginated file list
 *           - File metadata (size, type, upload date)
 *           - Download URLs
 *           - Pagination information
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/FilesListResponse'
 *             examples:
 *               success:
 *                 summary: Successful file listing
 *                 value:
 *                   success: true
 *                   message: "Files retrieved successfully"
 *                   data:
 *                     - id: "cm123456789file1"
 *                       filename: "presentation.pptx"
 *                       originalName: "My Presentation.pptx"
 *                       fileSize: 2097152
 *                       fileType: "document"
 *                       mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation"
 *                       checksum: "sha256:def456..."
 *                       folderId: "cm123456789folder"
 *                       uploadedAt: "2024-01-15T10:30:00.000Z"
 *                       downloadUrl: "/api/files/cm123456789file1/download"
 *                     - id: "cm123456789file2"
 *                       filename: "photo.jpg"
 *                       originalName: "Vacation Photo.jpg"
 *                       fileSize: 1572864
 *                       fileType: "image"
 *                       mimeType: "image/jpeg"
 *                       checksum: "sha256:ghi789..."
 *                       folderId: null
 *                       uploadedAt: "2024-01-14T15:20:00.000Z"
 *                       downloadUrl: "/api/files/cm123456789file2/download"
 *                   pagination:
 *                     page: 1
 *                     limit: 20
 *                     total: 47
 *                     pages: 3
 *                     hasNext: true
 *                     hasPrev: false
 *                   timestamp: "2024-01-15T10:30:00.000Z"
 *               empty_folder:
 *                 summary: Empty folder result
 *                 value:
 *                   success: true
 *                   message: "No files found"
 *                   data: []
 *                   pagination:
 *                     page: 1
 *                     limit: 20
 *                     total: 0
 *                     pages: 0
 *                     hasNext: false
 *                     hasPrev: false
 *                   timestamp: "2024-01-15T10:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/files/search:
 *   get:
 *     summary: Search files by name, content, and metadata
 *     description: |
 *       Powerful file search với advanced filters:
 *       - **Text search**: Search in file names, descriptions, and metadata
 *       - **Type filtering**: Filter by file type (image, document, video, etc.)
 *       - **MIME type filtering**: Specific MIME type filtering
 *       - **Folder filtering**: Search within specific folders
 *       - **Tag filtering**: Filter by custom tags
 *       - **Date range**: Filter by creation/modification date
 *       - **Size range**: Filter by file size
 *       - **Advanced sorting**: Multiple sort options
 *       - **Pagination**: Efficient result pagination
 *     tags: [Files]
 *     parameters: 
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Search query (searches in name, originalName, description)
 *         example: "project report"
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [image, document, video, audio, text, archive, other]
 *         description: File type filter
 *         example: "document"
 *       - in: query
 *         name: mimeType
 *         schema:
 *           type: string
 *         description: Specific MIME type filter
 *         example: "application/pdf"
 *       - in: query
 *         name: folderId
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Search within specific folder (empty for root)
 *         example: "cm123456789folder"
 *       - in: query
 *         name: tags
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         style: form
 *         explode: true
 *         description: Filter by tags
 *         example: ["important", "project"]
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for date range filter
 *         example: "2024-01-01T00:00:00Z"
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for date range filter
 *         example: "2024-12-31T23:59:59Z"
 *       - in: query
 *         name: sizeMin
 *         schema:
 *           type: integer
 *         description: Minimum file size in bytes
 *         example: 1048576
 *       - in: query
 *         name: sizeMax
 *         schema:
 *           type: integer
 *         description: Maximum file size in bytes
 *         example: 104857600
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [name, size, created, modified, type]
 *           default: name
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: asc
 *         description: Sort order
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *           minimum: 1
 *           maximum: 100
 *         description: Items per page
 *     responses:
 *       200:
 *         description: |
 *           **Search completed successfully!**
 *           
 *           Results include:
 *           - Matched files với highlighting
 *           - Advanced filtering applied
 *           - Sorted according to criteria
 *           - Paginated results
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FileResponse'
 *                     pagination:
 *                       $ref: '#/components/schemas/PaginationResponse'
 *             example:
 *               success: true
 *               data:
 *                 - id: "cm123456789abcdef"
 *                   name: "Project Report Q4"
 *                   originalName: "project_report_q4_2024.pdf"
 *                   size: 2048576
 *                   type: "document"
 *                   mimeType: "application/pdf"
 *                   url: "http://localhost:7003/api/files/download/cm123456789abcdef"
 *                   metadata:
 *                     description: "Quarterly project progress report"
 *                     tags: ["project", "report", "q4"]
 *                     department: "Engineering"
 *                   createdAt: "2024-01-15T10:30:00.000Z"
 *                   updatedAt: "2024-01-15T14:45:00.000Z"
 *               pagination:
 *                 page: 1
 *                 limit: 20
 *                 total: 25
 *                 totalPages: 2
 *                 hasNext: true
 *                 hasPrev: false
 *               timestamp: "2024-01-15T16:00:00.000Z"
 *       400:
 *         description: Invalid search parameters
 *       401:
 *         description: Authentication required
 *       429:
 *         description: Too many search requests (rate limited)
 */

/**
 * @swagger
 * /api/files/recent:
 *   get:
 *     summary: Get recently accessed files
 *     description: |
 *       Retrieve recently accessed files với features:
 *       - **Recent activity**: Files ordered by last modification
 *       - **User-specific**: Only user's accessible files
 *       - **Metadata included**: Full file information
 *       - **Pagination**: Efficient browsing of recent files
 *       - **Quick access**: Perfect for "recent files" menus
 *     tags: [Files]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *           minimum: 1
 *           maximum: 100
 *         description: Items per page
 *     responses:
 *       200:
 *         description: |
 *           **Recent files retrieved successfully!**
 *           
 *           Files are:
 *           - Ordered by last modification (newest first)
 *           - Including full metadata
 *           - Paginated for performance
 *           - User-specific results only
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/FileResponse'
 *                     pagination:
 *                       $ref: '#/components/schemas/PaginationResponse'
 *             example:
 *               success: true
 *               data:
 *                 - id: "cm999888777recent"
 *                   name: "Meeting Notes"
 *                   originalName: "meeting_notes_2024.docx"
 *                   size: 1024000
 *                   type: "document"
 *                   mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
 *                   url: "http://localhost:7003/api/files/download/cm999888777recent"
 *                   folder:
 *                     id: "cm123456789folder"
 *                     name: "Documents"
 *                     path: "/Documents"
 *                   metadata:
 *                     description: "Team meeting notes"
 *                     tags: ["meeting", "notes"]
 *                   createdAt: "2024-01-14T09:00:00.000Z"
 *                   updatedAt: "2024-01-15T16:00:00.000Z"
 *               pagination:
 *                 page: 1
 *                 limit: 20
 *                 total: 50
 *                 totalPages: 3
 *                 hasNext: true
 *                 hasPrev: false
 *               timestamp: "2024-01-15T16:00:00.000Z"
 *       401:
 *         description: Authentication required
 *       429:
 *         description: Too many requests (rate limited)
 */

/**
 * @swagger
 * /api/files/bulk/delete:
 *   post:
 *     summary: Bulk delete multiple files
 *     description: |
 *       Perform bulk deletion of multiple files với features:
 *       - **Batch processing**: Delete up to 100 files at once
 *       - **Soft/Hard delete**: Choose between soft delete (default) or permanent deletion
 *       - **Detailed reporting**: Get success/failure status for each file
 *       - **Quota management**: Automatically free up user storage quota
 *       - **Access control**: Only delete files owned by the user
 *       - **Error resilience**: Continue processing if some files fail
 *       - **Audit trail**: Track all deletion attempts và results
 *     tags: [Files]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fileIds
 *             properties:
 *               fileIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *                 minItems: 1
 *                 maxItems: 100
 *                 description: Array of file IDs to delete
 *                 example: ["cm123456789abcdef", "cm987654321fedcba", "cm555666777aaabbb"]
 *               permanent:
 *                 type: boolean
 *                 default: false
 *                 description: If true, permanently delete files (cannot be recovered)
 *                 example: false
 *           examples:
 *             soft_delete:
 *               summary: Soft delete (default)
 *               value:
 *                 fileIds: ["cm123456789abcdef", "cm987654321fedcba"]
 *                 permanent: false
 *             permanent_delete:
 *               summary: Permanent deletion
 *               value:
 *                 fileIds: ["cm123456789abcdef"]
 *                 permanent: true
 *     responses:
 *       200:
 *         description: |
 *           **Bulk deletion completed!**
 *           
 *           Response includes:
 *           - Detailed success/failure breakdown
 *           - Storage quota freed up
 *           - Processing statistics
 *           - Individual file results
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         success:
 *                           type: array
 *                           items:
 *                             type: string
 *                           description: Successfully deleted file IDs
 *                           example: ["cm123456789abcdef", "cm987654321fedcba"]
 *                         failed:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               fileId:
 *                                 type: string
 *                                 description: File ID that failed
 *                               reason:
 *                                 type: string
 *                                 description: Failure reason
 *                           example:
 *                             - fileId: "cm555666777aaabbb"
 *                               reason: "File not found or access denied"
 *                         totalProcessed:
 *                           type: integer
 *                           description: Total files processed
 *                           example: 3
 *                         totalSuccessful:
 *                           type: integer
 *                           description: Successfully deleted files
 *                           example: 2
 *                         totalFailed:
 *                           type: integer
 *                           description: Failed deletion attempts
 *                           example: 1
 *             example:
 *               success: true
 *               data:
 *                 success: ["cm123456789abcdef", "cm987654321fedcba"]
 *                 failed:
 *                   - fileId: "cm555666777aaabbb"
 *                     reason: "File not found or access denied"
 *                 totalProcessed: 3
 *                 totalSuccessful: 2
 *                 totalFailed: 1
 *               timestamp: "2024-01-15T16:30:00.000Z"
 *       400:
 *         description: |
 *           **Invalid bulk delete request!**
 *           
 *           Common errors:
 *           - Empty or missing fileIds array
 *           - Too many files (max 100)
 *           - Invalid file ID format
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               missing_file_ids:
 *                 summary: Missing file IDs
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_REQUEST"
 *                     message: "fileIds array is required and must not be empty"
 *                   timestamp: "2024-01-15T16:30:00.000Z"
 *               too_many_files:
 *                 summary: Bulk limit exceeded
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "BULK_LIMIT_EXCEEDED"
 *                     message: "Maximum 100 files allowed per bulk operation"
 *                   timestamp: "2024-01-15T16:30:00.000Z"
 *       401:
 *         description: Authentication required
 *       429:
 *         description: Too many bulk operations (rate limited)
 */

/**
 * @swagger
 * /api/files/bulk/move:
 *   post:
 *     summary: Bulk move files to another folder
 *     description: |
 *       Perform bulk move of multiple files với features:
 *       - **Batch processing**: Move up to 100 files at once
 *       - **Folder validation**: Ensure target folder exists and is accessible
 *       - **Conflict detection**: Prevent name conflicts in target folder
 *       - **Detailed reporting**: Success/failure status for each file
 *       - **Access control**: Only move files owned by the user
 *       - **Error resilience**: Continue processing if some files fail
 *       - **Audit trail**: Track all move attempts và results
 *     tags: [Files]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fileIds
 *               - targetFolderId
 *             properties:
 *               fileIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *                 minItems: 1
 *                 maxItems: 100
 *                 description: Array of file IDs to move
 *                 example: ["cm123456789abcdef", "cm987654321fedcba"]
 *               targetFolderId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Target folder ID (null for root folder)
 *                 example: "cm777888999folder"
 *           examples:
 *             move_to_folder:
 *               summary: Move to specific folder
 *               value:
 *                 fileIds: ["cm123456789abcdef", "cm987654321fedcba"]
 *                 targetFolderId: "cm777888999folder"
 *             move_to_root:
 *               summary: Move to root folder
 *               value:
 *                 fileIds: ["cm123456789abcdef"]
 *                 targetFolderId: null
 *     responses:
 *       200:
 *         description: |
 *           **Bulk move completed!**
 *           
 *           Response includes:
 *           - Detailed success/failure breakdown
 *           - Files organized in target folder
 *           - Processing statistics
 *           - Individual file results
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         success:
 *                           type: array
 *                           items:
 *                             type: string
 *                           description: Successfully moved file IDs
 *                         failed:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               fileId:
 *                                 type: string
 *                               reason:
 *                                 type: string
 *                         totalProcessed:
 *                           type: integer
 *                         totalSuccessful:
 *                           type: integer
 *                         totalFailed:
 *                           type: integer
 *             example:
 *               success: true
 *               data:
 *                 success: ["cm123456789abcdef"]
 *                 failed:
 *                   - fileId: "cm987654321fedcba"
 *                     reason: "A file with this name already exists in the target folder"
 *                 totalProcessed: 2
 *                 totalSuccessful: 1
 *                 totalFailed: 1
 *               timestamp: "2024-01-15T16:30:00.000Z"
 *       400:
 *         description: Invalid bulk move request
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Target folder not found
 *       429:
 *         description: Too many bulk operations (rate limited)
 */

/**
 * @swagger
 * /api/files/bulk/copy:
 *   post:
 *     summary: Bulk copy files to another location
 *     description: |
 *       Perform bulk copy of multiple files với features:
 *       - **Batch processing**: Copy up to 100 files at once
 *       - **Physical file duplication**: Creates new physical copies in storage
 *       - **Quota validation**: Ensures user has enough space for all copies
 *       - **Conflict resolution**: Auto-generates unique names for duplicates
 *       - **Metadata preservation**: Copies all metadata + tracking information
 *       - **Custom naming**: Optional name prefix for batch copies
 *       - **Detailed reporting**: Success/failure status for each file
 *       - **Access control**: Only copy files owned by the user
 *       - **Error resilience**: Continue processing if some files fail
 *     tags: [Files]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - fileIds
 *             properties:
 *               fileIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uuid
 *                 minItems: 1
 *                 maxItems: 100
 *                 description: Array of file IDs to copy
 *                 example: ["cm123456789abcdef", "cm987654321fedcba"]
 *               targetFolderId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Target folder ID (null for root folder)
 *                 example: "cm777888999folder"
 *               namePrefix:
 *                 type: string
 *                 default: "Copy of"
 *                 maxLength: 50
 *                 description: Prefix for copied file names
 *                 example: "Backup of"
 *           examples:
 *             simple_copy:
 *               summary: Simple bulk copy to root
 *               value:
 *                 fileIds: ["cm123456789abcdef", "cm987654321fedcba"]
 *             copy_to_folder:
 *               summary: Copy to specific folder
 *               value:
 *                 fileIds: ["cm123456789abcdef"]
 *                 targetFolderId: "cm777888999folder"
 *             custom_prefix:
 *               summary: Copy with custom name prefix
 *               value:
 *                 fileIds: ["cm123456789abcdef", "cm987654321fedcba"]
 *                 targetFolderId: "cm777888999folder"
 *                 namePrefix: "Archive of"
 *     responses:
 *       200:
 *         description: |
 *           **Bulk copy completed!**
 *           
 *           Response includes:
 *           - Detailed success/failure breakdown
 *           - New file copies created
 *           - Storage quota updated
 *           - Processing statistics
 *           - Individual copy results
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         success:
 *                           type: array
 *                           items:
 *                             type: string
 *                           description: Successfully copied source file IDs
 *                           example: ["cm123456789abcdef", "cm987654321fedcba"]
 *                         failed:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               fileId:
 *                                 type: string
 *                                 description: Source file ID that failed
 *                               reason:
 *                                 type: string
 *                                 description: Failure reason
 *                           example:
 *                             - fileId: "cm555666777aaabbb"
 *                               reason: "Copy failed: Insufficient storage space"
 *                         totalProcessed:
 *                           type: integer
 *                           description: Total files processed
 *                           example: 3
 *                         totalSuccessful:
 *                           type: integer
 *                           description: Successfully copied files
 *                           example: 2
 *                         totalFailed:
 *                           type: integer
 *                           description: Failed copy attempts
 *                           example: 1
 *             example:
 *               success: true
 *               data:
 *                 success: ["cm123456789abcdef", "cm987654321fedcba"]
 *                 failed:
 *                   - fileId: "cm555666777aaabbb"
 *                     reason: "File not found or access denied"
 *                 totalProcessed: 3
 *                 totalSuccessful: 2
 *                 totalFailed: 1
 *               timestamp: "2024-01-15T16:45:00.000Z"
 *       400:
 *         description: |
 *           **Invalid bulk copy request!**
 *           
 *           Common errors:
 *           - Empty or missing fileIds array
 *           - Too many files (max 100)
 *           - Insufficient quota for copies
 *           - Invalid target folder
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               quota_exceeded:
 *                 summary: Insufficient quota
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "QUOTA_EXCEEDED"
 *                     message: "Bulk copy operation would exceed available quota (2.1GB remaining, 3.5GB needed)"
 *                   timestamp: "2024-01-15T16:45:00.000Z"
 *               missing_file_ids:
 *                 summary: Missing file IDs
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_REQUEST"
 *                     message: "fileIds array is required and must not be empty"
 *                   timestamp: "2024-01-15T16:45:00.000Z"
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Target folder not found
 *       429:
 *         description: Too many bulk operations (rate limited)
 */

/**
 * @swagger
 * /api/files/duplicates:
 *   get:
 *     summary: Find duplicate files in user storage
 *     description: |
 *       Advanced duplicate file detection với comprehensive analysis:
 *       - **Checksum-based detection**: Uses SHA256 checksums for accurate duplicate identification
 *       - **Storage optimization**: Calculate potential space savings from removing duplicates
 *       - **Flexible filtering**: Filter by file size, type, folders, và hidden files
 *       - **Smart sorting**: Sort by potential savings, duplicate count, or file size
 *       - **Detailed analysis**: Complete duplicate group information với statistics
 *       - **Performance optimized**: Process large file collections efficiently
 *       - **Enterprise insights**: Comprehensive reporting for storage management
 *     tags: [Files]
 *     parameters:
 *       - in: query
 *         name: minFileSize
 *         schema:
 *           type: integer
 *           default: 1024
 *           minimum: 0
 *         description: Minimum file size to consider (in bytes)
 *         example: 1048576
 *       - in: query
 *         name: includeHidden
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include files in hidden folders (starting with . or _)
 *         example: false
 *       - in: query
 *         name: fileTypes
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         style: form
 *         explode: true
 *         description: Filter by specific file types
 *         example: ["image", "document"]
 *       - in: query
 *         name: folderIds
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             format: uuid
 *         style: form
 *         explode: true
 *         description: Analyze specific folders only
 *         example: ["cm123456789folder", "cm987654321folder"]
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [savings, count, size]
 *           default: savings
 *         description: Sort duplicate groups by criteria
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order for duplicate groups
 *     responses:
 *       200:
 *         description: |
 *           **Duplicate detection completed successfully!**
 *           
 *           Response includes:
 *           - Duplicate groups organized by identical checksums
 *           - Detailed file information for each duplicate
 *           - Storage optimization statistics
 *           - Potential space savings analysis
 *           - Comprehensive summary metrics
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         duplicateGroups:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               checksum:
 *                                 type: string
 *                                 description: SHA256 checksum of duplicate files
 *                                 example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
 *                               fileSize:
 *                                 type: integer
 *                                 description: Size of each duplicate file (bytes)
 *                                 example: 2048576
 *                               totalSize:
 *                                 type: integer
 *                                 description: Total size of all duplicates
 *                                 example: 8194304
 *                               duplicateCount:
 *                                 type: integer
 *                                 description: Number of duplicate files
 *                                 example: 4
 *                               potentialSavings:
 *                                 type: integer
 *                                 description: Storage space that could be saved
 *                                 example: 6145728
 *                               files:
 *                                 type: array
 *                                 items:
 *                                   type: object
 *                                   properties:
 *                                     id:
 *                                       type: string
 *                                       example: "cm123456789abcdef"
 *                                     name:
 *                                       type: string
 *                                       example: "Project Document"
 *                                     originalName:
 *                                       type: string
 *                                       example: "project_document_v2.pdf"
 *                                     size:
 *                                       type: integer
 *                                       example: 2048576
 *                                     type:
 *                                       type: string
 *                                       example: "document"
 *                                     mimeType:
 *                                       type: string
 *                                       example: "application/pdf"
 *                                     url:
 *                                       type: string
 *                                       example: "http://localhost:7003/api/files/download/cm123456789abcdef"
 *                                     folder:
 *                                       type: object
 *                                       properties:
 *                                         id:
 *                                           type: string
 *                                         name:
 *                                           type: string
 *                                         path:
 *                                           type: string
 *                                     createdAt:
 *                                       type: string
 *                                       format: date-time
 *                                     updatedAt:
 *                                       type: string
 *                                       format: date-time
 *                         summary:
 *                           type: object
 *                           properties:
 *                             totalDuplicateGroups:
 *                               type: integer
 *                               description: Number of duplicate file groups found
 *                               example: 15
 *                             totalDuplicateFiles:
 *                               type: integer
 *                               description: Total number of duplicate files
 *                               example: 47
 *                             totalWastedSpace:
 *                               type: integer
 *                               description: Total wasted storage space (bytes)
 *                               example: 157286400
 *                             totalPotentialSavings:
 *                               type: integer
 *                               description: Total potential storage savings (bytes)
 *                               example: 157286400
 *                             largestDuplicateGroup:
 *                               type: integer
 *                               description: Size of largest duplicate group
 *                               example: 8
 *                             averageDuplicatesPerGroup:
 *                               type: number
 *                               description: Average number of duplicates per group
 *                               example: 3.13
 *             example:
 *               success: true
 *               data:
 *                 duplicateGroups:
 *                   - checksum: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
 *                     fileSize: 2048576
 *                     totalSize: 6145728
 *                     duplicateCount: 3
 *                     potentialSavings: 4097152
 *                     files:
 *                       - id: "cm123456789abcdef"
 *                         name: "Report Original"
 *                         originalName: "annual_report.pdf"
 *                         size: 2048576
 *                         type: "document"
 *                         mimeType: "application/pdf"
 *                         url: "http://localhost:7003/api/files/download/cm123456789abcdef"
 *                         folder:
 *                           id: "cm777888999folder"
 *                           name: "Reports"
 *                           path: "/Reports"
 *                         createdAt: "2024-01-10T10:00:00.000Z"
 *                         updatedAt: "2024-01-10T10:00:00.000Z"
 *                       - id: "cm987654321fedcba"
 *                         name: "Report Copy"
 *                         originalName: "annual_report_copy.pdf"
 *                         size: 2048576
 *                         type: "document"
 *                         mimeType: "application/pdf"
 *                         url: "http://localhost:7003/api/files/download/cm987654321fedcba"
 *                         folder:
 *                           id: "cm555666777folder"
 *                           name: "Backups"
 *                           path: "/Backups"
 *                         createdAt: "2024-01-12T14:30:00.000Z"
 *                         updatedAt: "2024-01-12T14:30:00.000Z"
 *               summary:
 *                 totalDuplicateGroups: 5
 *                 totalDuplicateFiles: 18
 *                 totalWastedSpace: 52428800
 *                 totalPotentialSavings: 52428800
 *                 largestDuplicateGroup: 6
 *                 averageDuplicatesPerGroup: 3.6
 *               timestamp: "2024-01-15T17:00:00.000Z"
 *       400:
 *         description: |
 *           **Invalid duplicate detection request!**
 *           
 *           Common errors:
 *           - Invalid query parameters
 *           - Invalid folder IDs
 *           - Invalid file type filters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Authentication required
 *       429:
 *         description: Too many duplicate detection requests (rate limited)
 */

/**
 * @swagger
 * /api/files/{fileId}/versions:
 *   post:
 *     summary: Create new version of existing file
 *     description: |
 *       Advanced file versioning system với enterprise capabilities:
 *       - **Content-based versioning**: Automatically detect content changes
 *       - **Smart version management**: Configurable version retention policies
 *       - **Change tracking**: Detailed change logs và metadata
 *       - **Quota management**: Version storage counts toward user quota
 *       - **Auto cleanup**: Optional automatic cleanup of old versions
 *       - **Content validation**: Prevents unnecessary versions for identical content
 *       - **Enterprise workflows**: Support for different change types
 *     tags: [Files, Versioning]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: The new version file to upload
 *               changeLog:
 *                 type: string
 *                 description: Optional change log describing the updates
 *                 example: "Fixed critical security vulnerability in authentication"
 *               changeType:
 *                 type: string
 *                 enum: [updated, renamed]
 *                 default: updated
 *                 description: Type of change being made
 *               keepPreviousVersions:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *                 description: Whether to keep previous versions
 *               autoCleanup:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "false"
 *                 description: Auto cleanup old versions after creation
 *               maxVersionsToKeep:
 *                 type: string
 *                 default: "10"
 *                 description: Maximum number of versions to keep (for auto cleanup)
 *             required:
 *               - file
 *     responses:
 *       201:
 *         description: |
 *           **New file version created successfully!**
 *           
 *           Response includes:
 *           - Complete version information
 *           - Version number và change tracking
 *           - Storage path và access URL
 *           - Change log và metadata
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: "cmv1640995200abc123"
 *                         fileId:
 *                           type: string
 *                           example: "cm123456789abcdef"
 *                         versionNumber:
 *                           type: integer
 *                           example: 3
 *                         name:
 *                           type: string
 *                           example: "project_document_v3.pdf"
 *                         originalName:
 *                           type: string
 *                           example: "project_document_v3.pdf"
 *                         size:
 *                           type: integer
 *                           example: 2048576
 *                         checksum:
 *                           type: string
 *                           example: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
 *                         mimeType:
 *                           type: string
 *                           example: "application/pdf"
 *                         url:
 *                           type: string
 *                           example: "http://localhost:7003/api/files/cm123456789abcdef/versions/cmv1640995200abc123/download"
 *                         isLatest:
 *                           type: boolean
 *                           example: true
 *                         changeLog:
 *                           type: string
 *                           example: "Updated with latest requirements"
 *                         changeType:
 *                           type: string
 *                           example: "updated"
 *                         metadata:
 *                           type: object
 *                           example:
 *                             originalVersion: 2
 *                             createdFrom: "version_upload"
 *                             uploadedAt: "2024-01-15T17:00:00.000Z"
 *                         createdAt:
 *                           type: string
 *                           format: date-time
 *                         createdBy:
 *                           type: string
 *                           example: "user123"
 *             example:
 *               success: true
 *               data:
 *                 id: "cmv1640995200abc123"
 *                 fileId: "cm123456789abcdef"
 *                 versionNumber: 3
 *                 name: "project_document_v3.pdf"
 *                 originalName: "project_document_v3.pdf"
 *                 size: 2048576
 *                 checksum: "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6"
 *                 mimeType: "application/pdf"
 *                 url: "http://localhost:7003/api/files/cm123456789abcdef/versions/cmv1640995200abc123/download"
 *                 isLatest: true
 *                 changeLog: "Updated with latest requirements"
 *                 changeType: "updated"
 *                 metadata:
 *                   originalVersion: 2
 *                   createdFrom: "version_upload"
 *                   uploadedAt: "2024-01-15T17:00:00.000Z"
 *                 createdAt: "2024-01-15T17:00:00.000Z"
 *                 createdBy: "user123"
 *               timestamp: "2024-01-15T17:00:00.000Z"
 *       400:
 *         description: |
 *           **Version creation failed!**
 *           
 *           Common errors:
 *           - File upload required
 *           - No content changes detected
 *           - File not found
 *           - Quota exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Original file not found
 *       413:
 *         description: File too large or quota exceeded
 *       429:
 *         description: Too many version creation requests
 */

/**
 * @swagger
 * /api/files/{fileId}/versions:
 *   get:
 *     summary: Get complete version history for file
 *     description: |
 *       Comprehensive file version history với enterprise insights:
 *       - **Complete timeline**: Full version history với chronological ordering
 *       - **Detailed statistics**: Storage usage, version counts, và size analysis
 *       - **Change tracking**: Complete change logs và metadata for each version
 *       - **Access URLs**: Direct download links for each version
 *       - **Retention policy**: Information about version retention settings
 *       - **Version comparison**: Data for comparing versions
 *       - **Enterprise reporting**: Version analytics và storage optimization
 *     tags: [Files, Versioning]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     responses:
 *       200:
 *         description: |
 *           **Version history retrieved successfully!**
 *           
 *           Response includes:
 *           - Complete version timeline
 *           - Storage usage statistics
 *           - Retention policy information
 *           - Download URLs for all versions
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         fileId:
 *                           type: string
 *                           example: "cm123456789abcdef"
 *                         currentVersion:
 *                           type: integer
 *                           example: 5
 *                         totalVersions:
 *                           type: integer
 *                           example: 5
 *                         totalSizeAllVersions:
 *                           type: integer
 *                           example: 10485760
 *                         versions:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               versionNumber:
 *                                 type: integer
 *                               name:
 *                                 type: string
 *                               size:
 *                                 type: integer
 *                               checksum:
 *                                 type: string
 *                                 url:
 *                                   type: string
 *                               isLatest:
 *                                 type: boolean
 *                               changeLog:
 *                                 type: string
 *                               changeType:
 *                                 type: string
 *                               createdAt:
 *                                 type: string
 *                                 format: date-time
 *                               createdBy:
 *                                 type: string
 *                         retentionPolicy:
 *                           type: object
 *                           properties:
 *                             maxVersions:
 *                               type: integer
 *                             autoCleanup:
 *                               type: boolean
 *                             oldestVersionDate:
 *                               type: string
 *                               format: date-time
 *                             newestVersionDate:
 *                               type: string
 *                               format: date-time
 *             example:
 *               success: true
 *               data:
 *                 fileId: "cm123456789abcdef"
 *                 currentVersion: 3
 *                 totalVersions: 3
 *                 totalSizeAllVersions: 6291456
 *                 versions:
 *                   - id: "cmv1640995200abc123"
 *                     versionNumber: 3
 *                     name: "document_v3.pdf"
 *                     size: 2048576
 *                     checksum: "a1b2c3d4e5f6g7h8"
 *                     url: "http://localhost:7003/api/files/cm123456789abcdef/versions/cmv1640995200abc123/download"
 *                     isLatest: true
 *                     changeLog: "Final revision"
 *                     changeType: "updated"
 *                     createdAt: "2024-01-15T17:00:00.000Z"
 *                     createdBy: "user123"
 *                 retentionPolicy:
 *                   maxVersions: 10
 *                   autoCleanup: false
 *                   oldestVersionDate: "2024-01-10T10:00:00.000Z"
 *                   newestVersionDate: "2024-01-15T17:00:00.000Z"
 *               timestamp: "2024-01-15T17:00:00.000Z"
 *       401:
 *         description: Authentication required
 *       404:
 *         description: File not found or no access
 */

/**
 * @swagger
 * /api/files/{fileId}/versions/{versionId}/restore:
 *   post:
 *     summary: Restore file to specific version
 *     description: |
 *       Enterprise file restoration với advanced version management:
 *       - **Safe restoration**: Creates backup of current version before restore
 *       - **Flexible options**: Choose to create new version or direct restore
 *       - **Change tracking**: Full audit trail of restore operations
 *       - **Content validation**: Prevents restoring to same version
 *       - **Metadata preservation**: Maintains complete version history
 *       - **Rollback capability**: Easy rollback to previous state if needed
 *       - **Enterprise compliance**: Complete restore audit logging
 *     tags: [Files, Versioning]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *       - $ref: '#/components/parameters/VersionId'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               createNewVersion:
 *                 type: string
 *                 enum: ["true", "false"]
 *                 default: "true"
 *                 description: Create new version entry for restore operation
 *               changeLog:
 *                 type: string
 *                 description: Optional change log for restore operation
 *                 example: "Restored to stable version due to issues with v5"
 *     responses:
 *       200:
 *         description: |
 *           **File version restored successfully!**
 *           
 *           Response includes:
 *           - Restored version information
 *           - New version details (if createNewVersion was true)
 *           - Complete change tracking
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         id:
 *                           type: string
 *                           example: "cmv1640995300def456"
 *                         fileId:
 *                           type: string
 *                           example: "cm123456789abcdef"
 *                         versionNumber:
 *                           type: integer
 *                           example: 6
 *                         changeType:
 *                           type: string
 *                           example: "restored"
 *                         changeLog:
 *                           type: string
 *                           example: "Restored from version 2"
 *                         metadata:
 *                           type: object
 *                           properties:
 *                             restoredFrom:
 *                               type: string
 *                             restoredFromVersion:
 *                               type: integer
 *                             restoredAt:
 *                               type: string
 *                               format: date-time
 *             example:
 *               success: true
 *               data:
 *                 id: "cmv1640995300def456"
 *                 fileId: "cm123456789abcdef"
 *                 versionNumber: 4
 *                 name: "document_v2_restored.pdf"
 *                 changeType: "restored"
 *                 changeLog: "Restored from version 2 due to issues"
 *                 metadata:
 *                   restoredFrom: "cmv1640995100abc789"
 *                   restoredFromVersion: 2
 *                   restoredAt: "2024-01-15T18:00:00.000Z"
 *                 createdAt: "2024-01-15T18:00:00.000Z"
 *               timestamp: "2024-01-15T18:00:00.000Z"
 *       400:
 *         description: |
 *           **Restore operation failed!**
 *           
 *           Common errors:
 *           - Version not found
 *           - Already current version
 *           - Invalid restore options
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Authentication required
 *       404:
 *         description: File or version not found
 */

/**
 * @swagger
 * /api/files/{fileId}/versions/cleanup:
 *   post:
 *     summary: Cleanup old file versions
 *     description: |
 *       Advanced version cleanup với enterprise storage optimization:
 *       - **Intelligent cleanup**: Keep most recent versions, remove oldest
 *       - **Storage optimization**: Reclaim storage space from old versions
 *       - **Configurable retention**: Specify how many versions to keep
 *       - **Safe operation**: Never removes the current/latest version
 *       - **Detailed reporting**: Complete cleanup statistics và space saved
 *       - **Quota management**: Automatically updates user quota after cleanup
 *       - **Enterprise policies**: Support for company-wide retention policies
 *     tags: [Files, Versioning]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               maxVersionsToKeep:
 *                 type: string
 *                 default: "10"
 *                 description: Maximum number of versions to retain
 *                 example: "5"
 *     responses:
 *       200:
 *         description: |
 *           **Version cleanup completed successfully!**
 *           
 *           Response includes:
 *           - Number of versions deleted
 *           - Storage space recovered
 *           - Detailed cleanup information
 *           - Remaining versions count
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         fileId:
 *                           type: string
 *                           example: "cm123456789abcdef"
 *                         versionsDeleted:
 *                           type: integer
 *                           example: 3
 *                         spaceSaved:
 *                           type: integer
 *                           example: 6291456
 *                         versionsKept:
 *                           type: integer
 *                           example: 5
 *                         cleanupCriteria:
 *                           type: string
 *                           example: "Keeping 5 most recent versions"
 *                         deletedVersions:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               versionId:
 *                                 type: string
 *                               versionNumber:
 *                                 type: integer
 *                               size:
 *                                 type: integer
 *                               createdAt:
 *                                 type: string
 *                                 format: date-time
 *             example:
 *               success: true
 *               data:
 *                 fileId: "cm123456789abcdef"
 *                 versionsDeleted: 2
 *                 spaceSaved: 4194304
 *                 versionsKept: 3
 *                 cleanupCriteria: "Keeping 5 most recent versions"
 *                 deletedVersions:
 *                   - versionId: "cmv1640990000old123"
 *                     versionNumber: 1
 *                     size: 2097152
 *                     createdAt: "2024-01-10T10:00:00.000Z"
 *                   - versionId: "cmv1640992000old456"
 *                     versionNumber: 2
 *                     size: 2097152
 *                     createdAt: "2024-01-12T14:00:00.000Z"
 *               timestamp: "2024-01-15T19:00:00.000Z"
 *       400:
 *         description: Invalid cleanup parameters
 *       401:
 *         description: Authentication required  
 *       404:
 *         description: File not found
 */

/**
 * @swagger
 * /api/files/download/{fileId}:
 *   get:
 *     summary: Download file by ID
 *     description: |
 *       Download a specific file từ storage với features:
 *       - **Direct file download**: Stream file content to client
 *       - **Content-Type detection**: Proper MIME type headers
 *       - **Content-Disposition**: Original filename preservation
 *       - **Range support**: Partial content download (future)
 *       - **Access logging**: Track download activity
 *     tags: [Files]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     responses:
 *       200:
 *         description: |
 *           **File downloaded successfully!**
 *           
 *           Response headers include:
 *           - `Content-Type`: Detected MIME type
 *           - `Content-Disposition`: attachment; filename="original-name.ext"
 *           - `Content-Length`: File size in bytes
 *           - `Cache-Control`: Caching directives
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *               description: Binary file content
 *           image/jpeg:
 *             schema:
 *               type: string
 *               format: binary
 *               description: JPEG image file
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *               description: PNG image file
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *               description: PDF document file
 *           video/mp4:
 *             schema:
 *               type: string
 *               format: binary
 *               description: MP4 video file
 *           audio/mpeg:
 *             schema:
 *               type: string
 *               format: binary
 *               description: MP3 audio file
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Access denied - không có quyền download file này
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "ACCESS_DENIED"
 *                 message: "You don't have permission to download this file"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       404:
 *         description: File not found hoặc đã bị xóa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "FILE_NOT_FOUND"
 *                 message: "File not found or has been deleted"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       429:
 *         description: Too many download requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/files/{fileId}:
 *   delete:
 *     summary: Soft delete file
 *     description: |
 *       Soft delete a file từ storage với tính năng:
 *       - **Soft delete**: File được move to deleted folder thay vì xóa hoàn toàn
 *       - **Storage quota update**: Giải phóng quota space cho user
 *       - **Cascade delete**: Xóa associated shares và previews
 *       - **Recovery capability**: File có thể được restore (admin only)
 *       - **Audit logging**: Track deletion activity
 *     tags: [Files]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     responses:
 *       200:
 *         description: |
 *           **File deleted successfully!**
 *           
 *           Actions performed:
 *           - File moved to deleted folder
 *           - Storage quota updated
 *           - Associated shares invalidated
 *           - Preview files cleaned up
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SuccessResponse'
 *             example:
 *               success: true
 *               message: "File 'document.pdf' deleted successfully"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Access denied - không có quyền xóa file này
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "ACCESS_DENIED"
 *                 message: "You don't have permission to delete this file"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       404:
 *         description: File not found hoặc đã bị xóa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "FILE_NOT_FOUND"
 *                 message: "File not found or already deleted"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       429:
 *         description: Too many delete requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *   put:
 *     summary: Update file metadata and properties
 *     description: |
 *       Update file metadata và properties:
 *       - **Rename file**: Change file display name
 *       - **Move file**: Change folder location
 *       - **Update description**: Add or modify file description  
 *       - **Add tags**: Organize files với custom tags
 *       - **Custom metadata**: Store additional file information
 *       - **Conflict detection**: Prevent duplicate names in target folder
 *     tags: [Files]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 255
 *                 description: New file display name
 *                 example: "Updated Document Title"
 *               description:
 *                 type: string
 *                 description: File description or notes
 *                 example: "Important project document with latest updates"
 *               folderId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Target folder ID (null for root)
 *                 example: "cm987654321folder"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Array of custom tags for organization
 *                 example: ["important", "project-alpha", "2024"]
 *               metadata:
 *                 type: object
 *                 description: Custom metadata object
 *                 additionalProperties: true
 *                 example: 
 *                   department: "Engineering"
 *                   priority: "high"
 *                   reviewedBy: "john.doe@company.com"
 *           examples:
 *             rename_file:
 *               summary: Rename file
 *               value:
 *                 name: "Project_Report_Final_v2"
 *             move_file:
 *               summary: Move file to folder
 *               value:
 *                 folderId: "cm987654321folder"
 *             add_metadata:
 *               summary: Add tags and description
 *               value:
 *                 description: "Q4 financial analysis report"
 *                 tags: ["finance", "q4", "analysis"]
 *                 metadata:
 *                   department: "Finance"
 *                   confidential: true
 *     responses:
 *       200:
 *         description: |
 *           **File updated successfully!**
 *           
 *           File metadata đã được cập nhật:
 *           - Name conflicts resolved automatically
 *           - Folder hierarchy validated
 *           - Metadata merged với existing data
 *           - Tags organized và indexed
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/FileResponse'
 *             example:
 *               success: true
 *               data:
 *                 id: "cm123456789abcdef"
 *                 name: "Updated_Document_Title"
 *                 originalName: "original_document.pdf"
 *                 size: 2048576
 *                 type: "document"
 *                 mimeType: "application/pdf"
 *                 url: "http://localhost:7003/api/files/download/cm123456789abcdef"
 *                 folder:
 *                   id: "cm987654321folder"
 *                   name: "Projects"
 *                   path: "/Projects"
 *                 metadata:
 *                   description: "Updated project document"
 *                   tags: ["important", "project"]
 *                   department: "Engineering"
 *                 createdAt: "2024-01-15T10:30:00.000Z"
 *                 updatedAt: "2024-01-15T14:45:00.000Z"
 *               timestamp: "2024-01-15T14:45:00.000Z"
 *       400:
 *         description: |
 *           **Update validation failed!**
 *           
 *           Common errors:
 *           - Invalid file ID format
 *           - No update data provided
 *           - Name conflict in target folder
 *           - Invalid folder ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               name_conflict:
 *                 summary: File name conflict
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "FILE_NAME_CONFLICT"
 *                     message: "A file with this name already exists in the target folder"
 *                   timestamp: "2024-01-15T14:45:00.000Z"
 *               no_update_data:
 *                 summary: No data provided
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "NO_UPDATE_DATA"
 *                     message: "At least one field must be provided for update"
 *                   timestamp: "2024-01-15T14:45:00.000Z"
 *       401:
 *         description: Authentication required
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: File not found or access denied
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "FILE_NOT_FOUND"
 *                 message: "File not found or access denied"
 *               timestamp: "2024-01-15T14:45:00.000Z"
 *       429:
 *         description: Too many update requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/files/{fileId}/copy:
 *   post:
 *     summary: Copy file to another location
 *     description: |
 *       Create a copy of the file với các features:
 *       - **Physical file copy**: Creates new physical file copy
 *       - **Quota check**: Verifies user has enough space for copy
 *       - **Metadata preservation**: Copies all metadata and properties
 *       - **Custom naming**: Optional custom name for copy
 *       - **Folder targeting**: Copy to specific folder or root
 *       - **Conflict resolution**: Auto-generates unique names
 *       - **Copy tracking**: Maintains copy relationship metadata
 *     tags: [Files]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 255
 *                 description: Custom name for copy (optional)
 *                 example: "Document Copy"
 *               folderId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Target folder ID (null for root)
 *                 example: "cm987654321folder"
 *               description:
 *                 type: string
 *                 description: Description for the copy
 *                 example: "Backup copy of original document"
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Tags for the copy
 *                 example: ["backup", "copy", "archive"]
 *               metadata:
 *                 type: object
 *                 additionalProperties: true
 *                 description: Additional metadata for copy
 *           examples:
 *             simple_copy:
 *               summary: Simple copy to root
 *               value: {}
 *             copy_to_folder:
 *               summary: Copy to specific folder
 *               value:
 *                 name: "Document Backup"
 *                 folderId: "cm987654321folder"
 *             custom_copy:
 *               summary: Copy with metadata
 *               value:
 *                 name: "Project Report Copy"
 *                 description: "Archive copy for backup"
 *                 tags: ["archive", "backup"]
 *                 metadata:
 *                   purpose: "backup"
 *                   created_by: "system"
 *     responses:
 *       201:
 *         description: |
 *           **File copied successfully!**
 *           
 *           Copy created with:
 *           - New unique file ID
 *           - Physical file duplicated in storage
 *           - All metadata preserved và enhanced
 *           - Proper folder organization
 *           - Copy relationship tracked
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/FileResponse'
 *             example:
 *               success: true
 *               data:
 *                 id: "cm999888777newcopy"
 *                 name: "Copy of Document"
 *                 originalName: "document.pdf"
 *                 size: 2048576
 *                 type: "document"
 *                 mimeType: "application/pdf"
 *                 url: "http://localhost:7003/api/files/download/cm999888777newcopy"
 *                 folder:
 *                   id: "cm987654321folder"
 *                   name: "Backups"
 *                   path: "/Backups"
 *                 metadata:
 *                   copiedFrom: "cm123456789abcdef"
 *                   copiedAt: "2024-01-15T14:45:00.000Z"
 *                   originalPath: "users/user123/2024/original.pdf"
 *                 createdAt: "2024-01-15T14:45:00.000Z"
 *                 updatedAt: "2024-01-15T14:45:00.000Z"
 *               timestamp: "2024-01-15T14:45:00.000Z"
 *       400:
 *         description: |
 *           **Copy operation failed!**
 *           
 *           Common errors:
 *           - Insufficient quota for copy
 *           - Invalid source file ID
 *           - Target folder not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               quota_exceeded:
 *                 summary: Insufficient quota
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "QUOTA_EXCEEDED"
 *                     message: "Copy operation would exceed available quota (1.2GB remaining)"
 *                   timestamp: "2024-01-15T14:45:00.000Z"
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Source file not found or access denied
 *       429:
 *         description: Too many copy requests (rate limited)
 */

/**
 * @swagger
 * /api/files/{fileId}/move:
 *   post:
 *     summary: Move file to another folder
 *     description: |
 *       Move file to different folder với features:
 *       - **Folder relocation**: Change file's parent folder
 *       - **Name conflict check**: Prevents duplicate names
 *       - **Metadata preservation**: Keeps all file properties
 *       - **No physical move**: Updates database relationship only
 *       - **Access validation**: Ensures user owns both file và folder
 *       - **Same folder detection**: Prevents redundant moves
 *     tags: [Files]
 *     parameters:
 *       - $ref: '#/components/parameters/FileId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - folderId
 *             properties:
 *               folderId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *                 description: Target folder ID (null for root folder)
 *                 example: "cm987654321folder"
 *           examples:
 *             move_to_folder:
 *               summary: Move to specific folder
 *               value:
 *                 folderId: "cm987654321folder"
 *             move_to_root:
 *               summary: Move to root folder
 *               value:
 *                 folderId: null
 *     responses:
 *       200:
 *         description: |
 *           **File moved successfully!**
 *           
 *           File relocated with:
 *           - Updated folder relationship
 *           - All metadata preserved
 *           - No physical file movement
 *           - Updated timestamps
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/FileResponse'
 *             example:
 *               success: true
 *               data:
 *                 id: "cm123456789abcdef"
 *                 name: "document"
 *                 originalName: "document.pdf"
 *                 size: 2048576
 *                 type: "document"
 *                 mimeType: "application/pdf"
 *                 url: "http://localhost:7003/api/files/download/cm123456789abcdef"
 *                 folder:
 *                   id: "cm987654321folder"
 *                   name: "Projects"
 *                   path: "/Projects"
 *                 metadata:
 *                   description: "Project document"
 *                 createdAt: "2024-01-15T10:30:00.000Z"
 *                 updatedAt: "2024-01-15T14:45:00.000Z"
 *               timestamp: "2024-01-15T14:45:00.000Z"
 *       400:
 *         description: |
 *           **Move operation failed!**
 *           
 *           Common errors:
 *           - File already in target folder
 *           - Name conflict in target folder
 *           - Invalid folder ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               already_in_folder:
 *                 summary: File already in target folder
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ALREADY_IN_FOLDER"
 *                     message: "File is already in the target folder"
 *                   timestamp: "2024-01-15T14:45:00.000Z"
 *               name_conflict:
 *                 summary: Name conflict
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "FILE_NAME_CONFLICT"
 *                     message: "A file with this name already exists in the target folder"
 *                   timestamp: "2024-01-15T14:45:00.000Z"
 *       401:
 *         description: Authentication required
 *       404:
 *         description: File or target folder not found or access denied
 *       429:
 *         description: Too many move requests (rate limited)
 */

/**
 * @swagger
 * /api/files/quota:
 *   get:
 *     summary: Get user storage quota information
 *     description: |
 *       Retrieve detailed storage quota information cho current user:
 *       - **Used storage**: Current storage usage in bytes
 *       - **Total quota**: 10GB limit per user
 *       - **Available space**: Remaining storage capacity
 *       - **Usage percentage**: Visual representation of usage
 *       - **Real-time calculation**: Updated in real-time
 *     tags: [Storage]
 *     responses:
 *       200:
 *         description: |
 *           **Quota information retrieved successfully!**
 *           
 *           Response includes:
 *           - Current usage in bytes và human-readable format
 *           - Total quota (10GB = 10,737,418,240 bytes)
 *           - Available remaining space
 *           - Usage percentage for progress bars
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/QuotaInfo'
 *             example:
 *               success: true
 *               message: "Storage quota retrieved successfully"
 *               data:
 *                 used: 2684354560
 *                 total: 10737418240
 *                 available: 8053063680
 *                 percentage: 25.0
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many quota check requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/files/admin/stats:
 *   get:
 *     summary: Get system-wide storage statistics (Admin Only)
 *     description: |
 *       Retrieve comprehensive storage statistics cho administrators:
 *       - **System overview**: Total files, folders, storage usage across all users
 *       - **File type breakdown**: Statistics by image, document, video, audio
 *       - **User analytics**: Per-user usage patterns
 *       - **Growth trends**: Storage usage over time
 *       - **Admin insights**: Performance and optimization recommendations
 *       
 *       **Required Permissions**: `super_admin` or `org_admin` role
 *     tags: [Storage]
 *     responses:
 *       200:
 *         description: |
 *           **Storage statistics retrieved successfully!**
 *           
 *           Comprehensive system analytics including:
 *           - Total system usage statistics
 *           - File type distribution và sizes
 *           - User quota utilization
 *           - Performance metrics
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/StorageStats'
 *             example:
 *               success: true
 *               message: "Storage statistics retrieved successfully"
 *               data:
 *                 totalFiles: 2847
 *                 totalFolders: 423
 *                 totalSize: 15736832000
 *                 fileTypeBreakdown:
 *                   image:
 *                     count: 1203
 *                     size: 8589934592
 *                   document:
 *                     count: 1389
 *                     size: 5368709120
 *                   video:
 *                     count: 185
 *                     size: 1610612736
 *                   audio:
 *                     count: 70
 *                     size: 167772160
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: |
 *           **Insufficient permissions!**
 *           
 *           Endpoint này chỉ dành cho administrators:
 *           - Required roles: `super_admin`, `org_admin`
 *           - Current user không có quyền truy cập
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "INSUFFICIENT_PERMISSIONS"
 *                 message: "Admin access required for storage statistics"
 *               timestamp: "2024-01-15T10:30:00.000Z"
 *       429:
 *         description: Too many admin requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/files/{fileId}/shares:
 *   get:
 *     summary: Get all shares for a specific file
 *     description: Retrieve all active shares for a file
 *     tags: [Files]
 *     parameters:
 *       - in: path
 *         name: fileId
 *         required: true
 *         schema:
 *           type: string
 *         description: File ID
 *     responses:
 *       200:
 *         description: File shares retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ShareResponse'
 */


