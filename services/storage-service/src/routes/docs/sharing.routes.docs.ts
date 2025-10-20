/**
 * Centralized Swagger docs for Sharing routes (moved from sharing.routes.ts)
 */

/**
 * @swagger
 * /api/shares:
 *   post:
 *     summary: Create advanced file/folder share với access control
 *     description: |
 *       Create sophisticated sharing links với comprehensive access control:
 *       - **Multi-type sharing**: Public, private, password-protected shares
 *       - **Granular permissions**: View, download, edit capabilities
 *       - **Time-based expiration**: Set expiration dates for shares
 *       - **Usage limits**: Control maximum downloads/accesses
 *       - **IP restrictions**: Limit access to specific IP addresses
 *       - **Advanced features**: Resharing, commenting, custom branding
 *       - **Audit trail**: Track all access attempts và activities
 *     tags: [Sharing]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ShareCreateRequest'
 *           examples:
 *             public_file_share:
 *               summary: Public file share với download permission
 *               value:
 *                 fileId: "cm123456789file"
 *                 shareType: "public"
 *                 permissionType: "download"
 *                 shareTitle: "Project Presentation"
 *                 expiresAt: "2024-12-31T23:59:59.000Z"
 *             password_folder_share:
 *               summary: Password-protected folder share
 *               value:
 *                 folderId: "cm123456789folder"
 *                 shareType: "password"
 *                 permissionType: "view"
 *                 password: "SecurePass123!"
 *                 maxDownloads: 50
 *                 shareTitle: "Team Documents"
 *                 shareDescription: "Internal documents for team collaboration"
 *                 canReshare: true
 *             private_restricted_share:
 *               summary: Private share với IP restrictions
 *               value:
 *                 fileId: "cm123456789confidential"
 *                 shareType: "private"
 *                 permissionType: "view"
 *                 allowedIps: ["192.168.1.100", "10.0.0.50"]
 *                 expiresAt: "2024-06-30T18:00:00.000Z"
 *                 shareTitle: "Confidential Report"
 *     responses:
 *       201:
 *         description: |
 *           **Share created successfully!**
 *           
 *           New share generated với:
 *           - Unique share token for access
 *           - Public URL for sharing
 *           - Access control settings applied
 *           - Expiration và limits configured
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/ShareResponse'
 *             example:
 *               success: true
 *               message: "Share created successfully"
 *               data:
 *                 id: "cm123456789share"
 *                 token: "abc123def456ghi789jkl"
 *                 fileId: "cm123456789file"
 *                 folderId: null
 *                 shareType: "public"
 *                 permissionType: "download"
 *                 expiresAt: "2024-12-31T23:59:59.000Z"
 *                 accessCount: 0
 *                 downloadCount: 0
 *                 createdAt: "2024-01-15T19:30:00.000Z"
 *                 shareUrl: "http://localhost:7003/api/shares/abc123def456ghi789jkl/access"
 *               timestamp: "2024-01-15T19:30:00.000Z"
 *       400:
 *         description: |
 *           **Bad Request - Share Creation Failed**
 *           
 *           Có thể do:
 *           - Neither fileId nor folderId provided
 *           - Both fileId và folderId provided (only one allowed)
 *           - Invalid share type or permission combination
 *           - Password required for password-protected shares
 *           - Invalid expiration date (past date)
 *           - Invalid IP addresses in allowedIps
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               missing_target:
 *                 summary: Missing file or folder ID
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_SHARE_TARGET"
 *                     message: "Either fileId or folderId must be provided"
 *                   timestamp: "2024-01-15T19:30:00.000Z"
 *               password_required:
 *                 summary: Password required for password share
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "PASSWORD_REQUIRED"
 *                     message: "Password is required for password-protected shares"
 *                   timestamp: "2024-01-15T19:30:00.000Z"
 *               invalid_expiration:
 *                 summary: Invalid expiration date
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_EXPIRATION_DATE"
 *                     message: "Expiration date cannot be in the past"
 *                   timestamp: "2024-01-15T19:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       404:
 *         description: File or folder not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "RESOURCE_NOT_FOUND"
 *                 message: "File or folder not found or you don't have access"
 *               timestamp: "2024-01-15T19:30:00.000Z"
 *       429:
 *         description: Too many share creation requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/shares:
 *   get:
 *     summary: List my active shares với detailed analytics
 *     description: |
 *       Retrieve a paginated list of user's shares với comprehensive analytics:
 *       - **Active shares listing**: All current shares you've created
 *       - **Access analytics**: View counts, download statistics
 *       - **Expiration tracking**: Monitor expiring shares
 *       - **Permission overview**: View share types và permissions
 *       - **Performance metrics**: Most accessed shares
 *       - **Filtering options**: Filter by type, status, expiration
 *       - **Sorting capabilities**: Multiple sort criteria
 *     tags: [Sharing]
 *     parameters:
 *       - $ref: '#/components/parameters/Page'
 *       - $ref: '#/components/parameters/Limit'
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         schema:
 *           type: string
 *           enum: [createdAt, accessCount, downloadCount, expiresAt, shareType]
 *           default: createdAt
 *           example: "createdAt"
 *       - name: sortOrder
 *         in: query
 *         description: Sort direction
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *           example: "desc"
 *       - name: shareType
 *         in: query
 *         description: Filter by share type
 *         schema:
 *           type: string
 *           enum: [public, private, password]
 *           example: "public"
 *       - name: status
 *         in: query
 *         description: Filter by share status
 *         schema:
 *           type: string
 *           enum: [active, expired, disabled]
 *           example: "active"
 *       - name: includeExpired
 *         in: query
 *         description: Include expired shares in results
 *         schema:
 *           type: boolean
 *           default: false
 *           example: true
 *       - name: resourceType
 *         in: query
 *         description: Filter by resource type
 *         schema:
 *           type: string
 *           enum: [file, folder]
 *           example: "file"
 *     responses:
 *       200:
 *         description: |
 *           **Shares retrieved successfully!**
 *           
 *           Response includes:
 *           - Paginated list of shares with analytics
 *           - Access counts và download statistics
 *           - Expiration status và remaining time
 *           - Resource information (files/folders)
 *           - Share URLs và tokens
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
 *                         $ref: '#/components/schemas/ShareResponse'
 *                     pagination:
 *                       $ref: '#/components/schemas/PaginationInfo'
 *                     analytics:
 *                       type: object
 *                       properties:
 *                         totalShares:
 *                           type: integer
 *                           example: 47
 *                         activeShares:
 *                           type: integer
 *                           example: 42
 *                         expiredShares:
 *                           type: integer
 *                           example: 5
 *                         totalViews:
 *                           type: integer
 *                           example: 1250
 *                         totalDownloads:
 *                           type: integer
 *                           example: 387
 *             examples:
 *               mixed_shares:
 *                 summary: Mixed file và folder shares
 *                 value:
 *                   success: true
 *                   message: "Shares retrieved successfully"
 *                   data:
 *                     - id: "cm123456789share1"
 *                       token: "abc123def456ghi"
 *                       fileId: "cm123456789file1"
 *                       folderId: null
 *                       shareType: "public"
 *                       permissionType: "download"
 *                       expiresAt: "2024-12-31T23:59:59.000Z"
 *                       accessCount: 45
 *                       downloadCount: 23
 *                       createdAt: "2024-01-15T10:00:00.000Z"
 *                       shareUrl: "http://localhost:7003/api/shares/abc123def456ghi/access"
 *                       resource:
 *                         type: "file"
 *                         name: "presentation.pdf"
 *                         size: 2048576
 *                     - id: "cm123456789share2"
 *                       token: "xyz789abc123def"
 *                       fileId: null
 *                       folderId: "cm123456789folder1"
 *                       shareType: "password"
 *                       permissionType: "view"
 *                       expiresAt: "2024-06-30T18:00:00.000Z"
 *                       accessCount: 12
 *                       downloadCount: 0
 *                       createdAt: "2024-01-10T14:30:00.000Z"
 *                       shareUrl: "http://localhost:7003/api/shares/xyz789abc123def/access"
 *                       resource:
 *                         type: "folder"
 *                         name: "Project Documents"
 *                         fileCount: 15
 *                   pagination:
 *                     page: 1
 *                     limit: 20
 *                     total: 47
 *                     pages: 3
 *                     hasNext: true
 *                     hasPrev: false
 *                   analytics:
 *                     totalShares: 47
 *                     activeShares: 42
 *                     expiredShares: 5
 *                     totalViews: 1250
 *                     totalDownloads: 387
 *                   timestamp: "2024-01-15T20:00:00.000Z"
 *               no_shares:
 *                 summary: User with no shares
 *                 value:
 *                   success: true
 *                   message: "No shares found"
 *                   data: []
 *                   pagination:
 *                     page: 1
 *                     limit: 20
 *                     total: 0
 *                     pages: 0
 *                     hasNext: false
 *                     hasPrev: false
 *                   analytics:
 *                     totalShares: 0
 *                     activeShares: 0
 *                     expiredShares: 0
 *                     totalViews: 0
 *                     totalDownloads: 0
 *                   timestamp: "2024-01-15T20:00:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many share listing requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/shares/{shareId}:
 *   put:
 *     summary: Update share settings với advanced controls
 *     description: |
 *       Update existing share configuration với comprehensive controls:
 *       - **Access type changes**: Convert between public, private, password-protected
 *       - **Permission updates**: Modify view, download, edit permissions
 *       - **Security settings**: Update passwords, IP restrictions
 *       - **Expiration management**: Extend or modify expiration dates
 *       - **Usage limits**: Change download/access limits
 *       - **Branding updates**: Modify titles, descriptions
 *       - **Feature toggles**: Enable/disable resharing, commenting
 *       - **Token regeneration**: Option to regenerate share token
 *     tags: [Sharing]
 *     parameters:
 *       - $ref: '#/components/parameters/ShareId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ShareUpdateRequest'
 *           examples:
 *             convert_to_password:
 *               summary: Convert public share to password-protected
 *               value:
 *                 shareType: "password"
 *                 password: "NewSecurePass123!"
 *                 shareTitle: "Updated Protected Documents"
 *                 shareDescription: "Now password protected for security"
 *             extend_expiration:
 *               summary: Extend share expiration date
 *               value:
 *                 expiresAt: "2025-06-30T23:59:59.000Z"
 *                 maxDownloads: 100
 *                 canReshare: true
 *             upgrade_permissions:
 *               summary: Upgrade from view to download permission
 *               value:
 *                 permissionType: "download"
 *                 shareTitle: "Now Downloadable - Project Files"
 *             disable_features:
 *               summary: Disable advanced features
 *               value:
 *                 canReshare: false
 *                 canComment: false
 *                 maxDownloads: 10
 *     responses:
 *       200:
 *         description: |
 *           **Share updated successfully!**
 *           
 *           Changes applied:
 *           - Share settings updated as requested
 *           - New permissions và restrictions active
 *           - Updated share URL (if token regenerated)
 *           - Access logs maintained for existing accesses
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/SuccessResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/ShareResponse'
 *             example:
 *               success: true
 *               message: "Share updated successfully"
 *               data:
 *                 id: "cm123456789share"
 *                 token: "abc123def456ghi789jkl"
 *                 fileId: "cm123456789file"
 *                 folderId: null
 *                 shareType: "password"
 *                 permissionType: "download"
 *                 expiresAt: "2025-06-30T23:59:59.000Z"
 *                 accessCount: 45
 *                 downloadCount: 23
 *                 createdAt: "2024-01-15T10:00:00.000Z"
 *                 updatedAt: "2024-01-15T20:15:00.000Z"
 *                 shareUrl: "http://localhost:7003/api/shares/abc123def456ghi789jkl/access"
 *               timestamp: "2024-01-15T20:15:00.000Z"
 *       400:
 *         description: |
 *           **Bad Request - Update Failed**
 *           
 *           Có thể do:
 *           - Invalid share type or permission combination
 *           - Password required when switching to password type
 *           - Invalid expiration date (past date)
 *           - Invalid IP addresses format
 *           - Conflicting settings (e.g., edit permission on expired share)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               password_required:
 *                 summary: Password required for password share
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "PASSWORD_REQUIRED"
 *                     message: "Password is required when switching to password-protected share"
 *                   timestamp: "2024-01-15T20:15:00.000Z"
 *               invalid_permission_combo:
 *                 summary: Invalid permission combination
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_PERMISSION_COMBINATION"
 *                     message: "Edit permission requires download permission to be enabled"
 *                   timestamp: "2024-01-15T20:15:00.000Z"
 *               past_expiration:
 *                 summary: Expiration date in the past
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_EXPIRATION_DATE"
 *                     message: "Expiration date cannot be in the past"
 *                   timestamp: "2024-01-15T20:15:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Access denied - không có quyền update share này
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "ACCESS_DENIED"
 *                 message: "You don't have permission to update this share"
 *               timestamp: "2024-01-15T20:15:00.000Z"
 *       404:
 *         description: Share not found hoặc đã bị xóa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "SHARE_NOT_FOUND"
 *                 message: "Share not found or has been deleted"
 *               timestamp: "2024-01-15T20:15:00.000Z"
 *       409:
 *         description: |
 *           **Conflict - Cannot Update**
 *           
 *           Share is in a state that conflicts with requested update:
 *           - Share has active users accessing it
 *           - Concurrent modification by another request
 *           - Resource (file/folder) has been modified
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "SHARE_UPDATE_CONFLICT"
 *                 message: "Share is currently being accessed và cannot be modified"
 *               timestamp: "2024-01-15T20:15:00.000Z"
 *       429:
 *         description: Too many update requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/shares/{shareId}:
 *   delete:
 *     summary: Delete share và revoke all access
 *     description: |
 *       Permanently delete a share và revoke all access immediately:
 *       - **Immediate revocation**: All share URLs become invalid instantly
 *       - **Access logs preservation**: Maintain access history for auditing
 *       - **Cleanup process**: Remove share tokens và temporary files
 *       - **Notification option**: Notify recent accessors of revocation
 *       - **Cascade effects**: Handle any dependent shares or references
 *       - **Statistics update**: Update user's sharing statistics
 *       - **Recovery prevention**: Permanent deletion with no recovery option
 *     tags: [Sharing]
 *     parameters:
 *       - $ref: '#/components/parameters/ShareId'
 *       - name: notifyAccessors
 *         in: query
 *         description: Notify recent accessors about share revocation
 *         schema:
 *           type: boolean
 *           default: false
 *           example: true
 *       - name: reason
 *         in: query
 *         description: Reason for share deletion (for audit logs)
 *         schema:
 *           type: string
 *           enum: [expired, security, cleanup, user_request]
 *           example: "security"
 *     responses:
 *       200:
 *         description: |
 *           **Share deleted successfully!**
 *           
 *           Actions completed:
 *           - Share token invalidated immediately
 *           - All active sessions terminated
 *           - Access logs preserved for audit
 *           - Statistics updated
 *           - Cleanup process initiated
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
 *                         shareId:
 *                           type: string
 *                           example: "cm123456789share"
 *                         token:
 *                           type: string
 *                           example: "abc123def456ghi789jkl"
 *                         totalAccesses:
 *                           type: integer
 *                           description: Total accesses before deletion
 *                           example: 45
 *                         totalDownloads:
 *                           type: integer
 *                           description: Total downloads before deletion
 *                           example: 23
 *                         activeSessionsTerminated:
 *                           type: integer
 *                           description: Number of active sessions terminated
 *                           example: 3
 *                         notificationsSent:
 *                           type: integer
 *                           description: Number of revocation notifications sent
 *                           example: 12
 *             example:
 *               success: true
 *               message: "Share deleted successfully và all access revoked"
 *               data:
 *                 shareId: "cm123456789share"
 *                 token: "abc123def456ghi789jkl"
 *                 totalAccesses: 45
 *                 totalDownloads: 23
 *                 activeSessionsTerminated: 3
 *                 notificationsSent: 12
 *               timestamp: "2024-01-15T20:30:00.000Z"
 *       401:
 *         description: JWT token missing hoặc invalid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Access denied - không có quyền delete share này
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "ACCESS_DENIED"
 *                 message: "You don't have permission to delete this share"
 *               timestamp: "2024-01-15T20:30:00.000Z"
 *       404:
 *         description: Share not found hoặc đã bị xóa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "SHARE_NOT_FOUND"
 *                 message: "Share not found or already deleted"
 *               timestamp: "2024-01-15T20:30:00.000Z"
 *       409:
 *         description: |
 *           **Conflict - Cannot Delete**
 *           
 *           Share cannot be deleted due to current state:
 *           - Share has critical dependencies
 *           - Active high-priority downloads in progress
 *           - Share is part of a batch operation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               active_downloads:
 *                 summary: Active downloads in progress
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ACTIVE_DOWNLOADS_IN_PROGRESS"
 *                     message: "Cannot delete share with 3 active downloads. Try again later."
 *                   timestamp: "2024-01-15T20:30:00.000Z"
 *               has_dependencies:
 *                 summary: Share has dependencies
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "SHARE_HAS_DEPENDENCIES"
 *                     message: "Share is referenced by other shares or processes"
 *                   timestamp: "2024-01-15T20:30:00.000Z"
 *       429:
 *         description: Too many delete requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/shares/{shareToken}/access:
 *   post:
 *     summary: Access shared content with authentication (Public Endpoint)
 *     description: |
 *       Access shared files/folders thông qua public share tokens:
 *       - **Public access**: No user authentication required
 *       - **Multi-type support**: Handle public, private, password-protected shares
 *       - **Access validation**: Check expiration, IP restrictions, usage limits
 *       - **Password verification**: Secure password checking for protected shares
 *       - **Content discovery**: Preview shared content before downloading
 *       - **Access logging**: Track all access attempts for security
 *       - **Rate limiting**: Prevent abuse of public endpoints
 *       - **Mobile-friendly**: Optimized for mobile share links
 *     tags: [Sharing]
 *     parameters:
 *       - $ref: '#/components/parameters/ShareToken'
 *       - name: preview
 *         in: query
 *         description: Return content preview instead of full access
 *         schema:
 *           type: boolean
 *           default: false
 *           example: false
 *       - name: userAgent
 *         in: header
 *         description: User agent for access logging
 *         schema:
 *           type: string
 *           example: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
 *       - name: X-Forwarded-For
 *         in: header
 *         description: Real IP address for IP restrictions
 *         schema:
 *           type: string
 *           example: "192.168.1.100"
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               password:
 *                 type: string
 *                 description: Password for password-protected shares
 *                 example: "SecurePass123!"
 *               requestedPermission:
 *                 type: string
 *                 enum: [view, download]
 *                 description: Requested permission level
 *                 default: view
 *                 example: "view"
 *           examples:
 *             password_access:
 *               summary: Access password-protected share
 *               value:
 *                 password: "SecurePass123!"
 *                 requestedPermission: "download"
 *             preview_access:
 *               summary: Preview share content
 *               value:
 *                 requestedPermission: "view"
 *     responses:
 *       200:
 *         description: |
 *           **Share accessed successfully!**
 *           
 *           Access granted với:
 *           - Content information và metadata
 *           - Available actions (view, download)
 *           - Access session established
 *           - Download URLs provided (if applicable)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SharedContentResponse'
 *             examples:
 *               file_access:
 *                 summary: Successful file share access
 *                 value:
 *                   success: true
 *                   message: "Share accessed successfully"
 *                   data:
 *                     share:
 *                       id: "cm123456789share"
 *                       token: "abc123def456ghi789jkl"
 *                       shareType: "public"
 *                       permissionType: "download"
 *                       expiresAt: "2024-12-31T23:59:59.000Z"
 *                       accessCount: 46
 *                       downloadCount: 23
 *                       shareUrl: "http://localhost:7003/api/shares/abc123def456ghi789jkl/access"
 *                     content:
 *                       type: "file"
 *                       id: "cm123456789file"
 *                       name: "presentation.pdf"
 *                       size: 2048576
 *                       mimeType: "application/pdf"
 *                       previewAvailable: true
 *                       downloadUrl: "/api/shares/abc123def456ghi789jkl/download"
 *                       previewUrl: "/api/previews/cm123456789file/content"
 *                       thumbnailUrl: "/api/previews/cm123456789file/thumbnail/300"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *               folder_access:
 *                 summary: Successful folder share access
 *                 value:
 *                   success: true
 *                   message: "Folder share accessed successfully"
 *                   data:
 *                     share:
 *                       id: "cm123456789share"
 *                       token: "xyz789abc123def456"
 *                       shareType: "password"
 *                       permissionType: "view"
 *                       expiresAt: "2024-06-30T18:00:00.000Z"
 *                       accessCount: 13
 *                       downloadCount: 0
 *                       shareUrl: "http://localhost:7003/api/shares/xyz789abc123def456/access"
 *                     content:
 *                       type: "folder"
 *                       id: "cm123456789folder"
 *                       name: "Project Documents"
 *                       fileCount: 15
 *                       folderCount: 3
 *                       totalSize: 25165824
 *                       path: "/Projects/Web Development"
 *                       contents:
 *                         - type: "file"
 *                           name: "readme.md"
 *                           size: 2048
 *                           mimeType: "text/markdown"
 *                         - type: "folder"
 *                           name: "assets"
 *                           fileCount: 12
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *       400:
 *         description: |
 *           **Bad Request - Access Failed**
 *           
 *           Có thể do:
 *           - Invalid or malformed share token
 *           - Share has expired
 *           - Maximum access limit reached
 *           - Invalid request parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               invalid_token:
 *                 summary: Invalid share token
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_SHARE_TOKEN"
 *                     message: "Share token is invalid or malformed"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *               share_expired:
 *                 summary: Share has expired
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "SHARE_EXPIRED"
 *                     message: "This share expired on 2024-01-10T23:59:59.000Z"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *               access_limit_exceeded:
 *                 summary: Maximum access limit reached
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "ACCESS_LIMIT_EXCEEDED"
 *                     message: "Maximum access limit of 100 has been reached"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *       403:
 *         description: |
 *           **Access Denied - Authentication Failed**
 *           
 *           Access không được phép do:
 *           - Wrong password for password-protected shares
 *           - IP address not in allowed list
 *           - Share disabled or restricted
 *           - Insufficient permissions for requested action
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               wrong_password:
 *                 summary: Incorrect password
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INCORRECT_PASSWORD"
 *                     message: "Password is incorrect for this password-protected share"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *               ip_not_allowed:
 *                 summary: IP address not allowed
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "IP_NOT_ALLOWED"
 *                     message: "Your IP address is not authorized to access this share"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *               share_disabled:
 *                 summary: Share has been disabled
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "SHARE_DISABLED"
 *                     message: "This share has been disabled by the owner"
 *                   timestamp: "2024-01-15T20:45:00.000Z"
 *       404:
 *         description: Share not found hoặc content đã bị xóa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "SHARE_NOT_FOUND"
 *                 message: "Share not found or the shared content has been deleted"
 *               timestamp: "2024-01-15T20:45:00.000Z"
 *       429:
 *         description: Too many access attempts (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

/**
 * @swagger
 * /api/shares/{shareToken}/download:
 *   get:
 *     summary: Download shared file directly (Public Endpoint)
 *     description: |
 *       Direct download of shared files thông qua public share tokens:
 *       - **Public download**: No user authentication required
 *       - **Direct streaming**: Efficient file transfer to client
 *       - **Access validation**: Real-time permission và expiration checking
 *       - **Password support**: Handle password-protected shares via query param
 *       - **Download tracking**: Increment download counters và logs
 *       - **Resume support**: Partial content download (HTTP Range)
 *       - **Mobile optimized**: Optimized for mobile devices và slow connections
 *       - **Security headers**: Proper Content-Disposition và security headers
 *     tags: [Sharing]
 *     parameters:
 *       - $ref: '#/components/parameters/ShareToken'
 *       - name: password
 *         in: query
 *         description: Password for password-protected shares
 *         schema:
 *           type: string
 *           example: "SecurePass123!"
 *       - name: inline
 *         in: query
 *         description: Display inline in browser instead of download
 *         schema:
 *           type: boolean
 *           default: false
 *           example: false
 *       - name: Range
 *         in: header
 *         description: HTTP Range header for partial content download
 *         schema:
 *           type: string
 *           example: "bytes=0-1023"
 *       - name: If-None-Match
 *         in: header
 *         description: ETag for cache validation
 *         schema:
 *           type: string
 *           example: '"abc123def456"'
 *     responses:
 *       200:
 *         description: |
 *           **File downloaded successfully!**
 *           
 *           Direct file stream với:
 *           - Original filename preserved
 *           - Proper Content-Type headers
 *           - Content-Length for progress tracking
 *           - Download counter incremented
 *           - Access logged for security
 *         headers:
 *           Content-Type:
 *             description: File MIME type
 *             schema:
 *               type: string
 *           Content-Length:
 *             description: File size in bytes
 *             schema:
 *               type: integer
 *           Content-Disposition:
 *             description: Filename và disposition
 *             schema:
 *               type: string
 *           ETag:
 *             description: Entity tag for caching
 *             schema:
 *               type: string
 *           Cache-Control:
 *             description: Caching directives
 *             schema:
 *               type: string
 *           X-Download-Count:
 *             description: Total download count for this share
 *             schema:
 *               type: integer
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *           image/jpeg:
 *             schema:
 *               type: string
 *               format: binary
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *           video/mp4:
 *             schema:
 *               type: string
 *               format: binary
 *           audio/mpeg:
 *             schema:
 *               type: string
 *               format: binary
 *           text/plain:
 *             schema:
 *               type: string
 *       206:
 *         description: |
 *           **Partial Content**
 *           
 *           Partial file download (HTTP Range request):
 *           - Supports resume downloads
 *           - Optimized for large files
 *           - Mobile-friendly streaming
 *         headers:
 *           Content-Range:
 *             description: Range of bytes being returned
 *             schema:
 *               type: string
 *               example: "bytes 0-1023/2048576"
 *           Content-Length:
 *             description: Size of partial content
 *             schema:
 *               type: integer
 *               example: 1024
 *         content:
 *           application/octet-stream:
 *             schema:
 *               type: string
 *               format: binary
 *       304:
 *         description: |
 *           **Not Modified**
 *           
 *           File hasn't changed since last download.
 *           Client can use cached version.
 *       400:
 *         description: |
 *           **Bad Request - Download Failed**
 *           
 *           Có thể do:
 *           - Invalid share token format
 *           - Share has expired
 *           - Download limit exceeded
 *           - Invalid Range header
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               share_expired:
 *                 summary: Share has expired
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "SHARE_EXPIRED"
 *                     message: "This share expired on 2024-01-10T23:59:59.000Z"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *               download_limit_exceeded:
 *                 summary: Download limit reached
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "DOWNLOAD_LIMIT_EXCEEDED"
 *                     message: "Maximum download limit of 10 has been reached"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *               invalid_range:
 *                 summary: Invalid Range header
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INVALID_RANGE"
 *                     message: "Range header format is invalid"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *       403:
 *         description: |
 *           **Access Denied - Download Not Allowed**
 *           
 *           Download không được phép do:
 *           - Wrong password for password-protected shares
 *           - IP address not in allowed list
 *           - Share only allows 'view' permission, not 'download'
 *           - Share has been disabled by owner
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               wrong_password:
 *                 summary: Incorrect password
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "INCORRECT_PASSWORD"  
 *                     message: "Password is required or incorrect for this share"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *               download_not_allowed:
 *                 summary: Download permission denied
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "DOWNLOAD_NOT_ALLOWED"
 *                     message: "This share only allows viewing, not downloading"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *               ip_restricted:
 *                 summary: IP address not allowed
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "IP_NOT_ALLOWED"
 *                     message: "Your IP address is not authorized to download from this share"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *       404:
 *         description: |
 *           **File Not Found**
 *           
 *           File không tồn tại hoặc không thể truy cập:
 *           - Share token không tồn tại
 *           - File đã bị xóa hoặc moved
 *           - Share đã bị revoked
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             examples:
 *               share_not_found:
 *                 summary: Share not found
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "SHARE_NOT_FOUND"
 *                     message: "Share not found or has been revoked"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *               file_deleted:
 *                 summary: File has been deleted
 *                 value:
 *                   success: false
 *                   error:
 *                     code: "FILE_DELETED"
 *                     message: "The shared file has been deleted by the owner"
 *                   timestamp: "2024-01-15T21:00:00.000Z"
 *       429:
 *         description: Too many download requests (rate limited)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "DOWNLOAD_RATE_LIMIT_EXCEEDED"
 *                 message: "Too many download requests. Please wait before downloading again."
 *               timestamp: "2024-01-15T21:00:00.000Z"
 *       500:
 *         description: |
 *           **Server Error - Download Failed**
 *           
 *           Internal server error during download:
 *           - File corruption detected
 *           - Storage system unavailable  
 *           - Temporary server issues
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error:
 *                 code: "DOWNLOAD_FAILED"
 *                 message: "File download failed due to server error. Please try again later."
 *               timestamp: "2024-01-15T21:00:00.000Z"
 */


