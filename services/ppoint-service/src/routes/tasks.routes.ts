/**
 * Task Management Routes
 * 
 * All task-related API endpoints with authentication, authorization,
 * rate limiting, and comprehensive Swagger documentation
 */

import { Router } from 'express';
import { taskController } from '../controllers/task.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { rateLimitMiddleware } from '../middleware/rateLimit.middleware';
import { 
  createTaskSchema,
  updateTaskSchema,
  assignTaskSchema,
  taskListQuerySchema,
  taskStatsQuerySchema,
  overdueTasksQuerySchema,
  taskIdParamSchema,
  myTasksQuerySchema,
  validateSchema
} from '../validators/task.validators';

/**
 * @swagger
 * components:
 *   schemas:
 *     Task:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: Unique task identifier
 *         title:
 *           type: string
 *           description: Task title
 *           maxLength: 200
 *         description:
 *           type: string
 *           nullable: true
 *           description: Task description
 *           maxLength: 2000
 *         categoryId:
 *           type: string
 *           nullable: true
 *           description: Task category ID
 *         organizationId:
 *           type: string
 *           nullable: true
 *           description: Organization ID
 *         createdBy:
 *           type: string
 *           description: User ID who created the task
 *         assignedTo:
 *           type: string
 *           nullable: true
 *           description: User ID assigned to the task
 *         status:
 *           type: string
 *           enum: [draft, pending, in_progress, completed, cancelled]
 *           description: Task status
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *           description: Task priority
 *         pointsReward:
 *           type: integer
 *           description: Points awarded for task completion
 *           minimum: 1
 *           maximum: 10000
 *         dueDate:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Task due date
 *         completedAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Task completion timestamp
 *         completedBy:
 *           type: string
 *           nullable: true
 *           description: User ID who completed the task
 *         metadata:
 *           type: object
 *           nullable: true
 *           description: Additional task metadata
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: Task creation timestamp
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: Task last update timestamp
 *       required:
 *         - id
 *         - title
 *         - createdBy
 *         - status
 *         - priority
 *         - pointsReward
 *         - createdAt
 *         - updatedAt
 * 
 *     CreateTaskRequest:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           description: Task title
 *           maxLength: 200
 *         description:
 *           type: string
 *           description: Task description
 *           maxLength: 2000
 *         categoryId:
 *           type: string
 *           description: Task category ID
 *         assignedTo:
 *           type: string
 *           description: User ID to assign the task to
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *           description: Task priority
 *           default: medium
 *         pointsReward:
 *           type: integer
 *           description: Points awarded for completion
 *           minimum: 1
 *           maximum: 10000
 *         dueDate:
 *           type: string
 *           format: date-time
 *           description: Task due date
 *         metadata:
 *           type: object
 *           description: Additional task metadata
 *       required:
 *         - title
 * 
 *     UpdateTaskRequest:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           maxLength: 200
 *         description:
 *           type: string
 *           maxLength: 2000
 *         categoryId:
 *           type: string
 *         assignedTo:
 *           type: string
 *         priority:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         pointsReward:
 *           type: integer
 *           minimum: 1
 *           maximum: 10000
 *         dueDate:
 *           type: string
 *           format: date-time
 *         metadata:
 *           type: object
 * 
 *     AssignTaskRequest:
 *       type: object
 *       properties:
 *         assignedTo:
 *           type: string
 *           description: User ID to assign the task to
 *       required:
 *         - assignedTo
 * 
 *     TaskStats:
 *       type: object
 *       properties:
 *         totalTasks:
 *           type: integer
 *           description: Total number of tasks
 *         completedTasks:
 *           type: integer
 *           description: Number of completed tasks
 *         pendingTasks:
 *           type: integer
 *           description: Number of pending tasks
 *         overdueTasks:
 *           type: integer
 *           description: Number of overdue tasks
 *         completionRate:
 *           type: number
 *           description: Task completion rate percentage
 *         averageCompletionTime:
 *           type: number
 *           description: Average completion time in hours
 *         totalPointsAwarded:
 *           type: integer
 *           description: Total points awarded from completed tasks
 * 
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 */

const router = Router();

/**
 * @swagger
 * /api/tasks:
 *   post:
 *     summary: Create a new task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateTaskRequest'
 *           examples:
 *             basic_task:
 *               summary: Basic task creation
 *               value:
 *                 title: "Complete Product Training"
 *                 description: "Watch training videos and pass quiz"
 *                 priority: "medium"
 *                 pointsReward: 100
 *             advanced_task:
 *               summary: Advanced task with metadata
 *               value:
 *                 title: "Sales Campaign Analysis"
 *                 description: "Analyze Q4 sales performance and create report"
 *                 priority: "high"
 *                 pointsReward: 250
 *                 assignedTo: "user_123"
 *                 dueDate: "2025-02-15T23:59:59Z"
 *                 metadata:
 *                   department: "sales"
 *                   estimatedHours: 8
 *     responses:
 *       201:
 *         description: Task created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Task'
 *                 message:
 *                   type: string
 *                   example: Task created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.post('/',
  ...authMiddleware.requireTaskCreation,
  validateSchema(createTaskSchema, 'body'),
  rateLimitMiddleware,
  taskController.createTask
);

/**
 * @swagger
 * /api/tasks:
 *   get:
 *     summary: List tasks with filtering options
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, in_progress, completed, cancelled]
 *         description: Filter by task status
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filter by task priority
 *       - in: query
 *         name: categoryId
 *         schema:
 *           type: string
 *         description: Filter by category ID
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *         description: Filter by assigned user ID
 *       - in: query
 *         name: createdBy
 *         schema:
 *           type: string
 *         description: Filter by creator user ID
 *       - in: query
 *         name: dueDateFrom
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter tasks due after this date
 *       - in: query
 *         name: dueDateTo
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Filter tasks due before this date
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 50
 *         description: Number of tasks to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *         description: Number of tasks to skip
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, dueDate, priority, status]
 *           default: createdAt
 *         description: Sort tasks by field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskListResponse'
 *             examples:
 *               task_list:
 *                 summary: List of tasks
 *                 value:
 *                   success: true
 *                   data:
 *                     - id: "task_123"
 *                       title: "Complete Training"
 *                       status: "pending"
 *                       priority: "medium"
 *                       pointsReward: 100
 *                       createdAt: "2025-01-30T10:00:00Z"
 *                   meta:
 *                     total: 25
 *                     limit: 20
 *                     offset: 0
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient permissions
 */
router.get('/',
  ...authMiddleware.requireTaskAccess,
  validateSchema(taskListQuerySchema, 'query'),
  taskController.listTasks
);

/**
 * @swagger
 * /api/tasks/stats:
 *   get:
 *     summary: Get task statistics
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: userOnly
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include only user's tasks in statistics
 *       - in: query
 *         name: dateFrom
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Statistics from this date
 *       - in: query
 *         name: dateTo
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Statistics until this date
 *     responses:
 *       200:
 *         description: Task statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/TaskStats'
 *             examples:
 *               task_stats:
 *                 summary: Task statistics example
 *                 value:
 *                   success: true
 *                   data:
 *                     totalTasks: 125
 *                     completedTasks: 98
 *                     pendingTasks: 20
 *                     overdueTasks: 7
 *                     completionRate: 78.4
 *                     averageCompletionTime: 24.5
 *                     totalPointsAwarded: 12750
 *       401:
 *         description: Authentication required
 */
router.get('/stats',
  ...authMiddleware.requireAuth,
  validateSchema(taskStatsQuerySchema, 'query'),
  taskController.getTaskStats
);

/**
 * @swagger
 * /api/tasks/my-tasks:
 *   get:
 *     summary: Get user's assigned tasks
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, in_progress, completed, cancelled]
 *         description: Filter by task status
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filter by task priority
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       200:
 *         description: User's assigned tasks retrieved successfully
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
 *                     $ref: '#/components/schemas/Task'
 *                 meta:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     offset:
 *                       type: integer
 *       401:
 *         description: Authentication required
 */
router.get('/my-tasks',
  ...authMiddleware.requireAuth,
  validateSchema(myTasksQuerySchema, 'query'),
  taskController.getMyTasks
);

/**
 * @swagger
 * /api/tasks/created-by-me:
 *   get:
 *     summary: Get user's created tasks
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [draft, pending, in_progress, completed, cancelled]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       200:
 *         description: User's created tasks retrieved successfully
 *       401:
 *         description: Authentication required
 */
router.get('/created-by-me',
  ...authMiddleware.requireAuth,
  validateSchema(myTasksQuerySchema, 'query'),
  taskController.getCreatedTasks
);

/**
 * @swagger
 * /api/tasks/overdue:
 *   get:
 *     summary: Get overdue tasks
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: assignedToMe
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Show only tasks assigned to current user
 *       - in: query
 *         name: includeInProgress
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include in-progress tasks in overdue list
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 0
 *     responses:
 *       200:
 *         description: Overdue tasks retrieved successfully
 *       401:
 *         description: Authentication required
 */
router.get('/overdue',
  ...authMiddleware.requireAuth,
  validateSchema(overdueTasksQuerySchema, 'query'),
  taskController.getOverdueTasks
);

/**
 * @swagger
 * /api/tasks/enums:
 *   get:
 *     summary: Get task enums (statuses, priorities, default points)
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Task enums retrieved successfully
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
 *                     statuses:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: [draft, pending, in_progress, completed, cancelled]
 *                     priorities:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: [low, medium, high, critical]
 *                     defaultPointsByPriority:
 *                       type: object
 *                       properties:
 *                         low:
 *                           type: integer
 *                           example: 50
 *                         medium:
 *                           type: integer
 *                           example: 100
 *                         high:
 *                           type: integer
 *                           example: 200
 *                         critical:
 *                           type: integer
 *                           example: 500
 *       401:
 *         description: Authentication required
 */
router.get('/enums',
  ...authMiddleware.requireAuth,
  taskController.getTaskEnums
);

/**
 * @swagger
 * /api/tasks/{id}:
 *   get:
 *     summary: Get task by ID
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Task'
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Task not found
 *   put:
 *     summary: Update task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateTaskRequest'
 *     responses:
 *       200:
 *         description: Task updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Task'
 *                 message:
 *                   type: string
 *                   example: Task updated successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized to update this task
 *       404:
 *         description: Task not found
 *   delete:
 *     summary: Delete task
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Task deleted successfully
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized to delete this task
 *       404:
 *         description: Task not found
 *       409:
 *         description: Cannot delete completed task
 */
router.get('/:id',
  ...authMiddleware.requireTaskAccess,
  validateSchema(taskIdParamSchema, 'params'),
  taskController.getTask
);

router.put('/:id',
  ...authMiddleware.requireTaskManagement,
  validateSchema(taskIdParamSchema, 'params'),
  validateSchema(updateTaskSchema, 'body'),
  rateLimitMiddleware,
  taskController.updateTask
);

router.delete('/:id',
  ...authMiddleware.requireTaskManagement,
  validateSchema(taskIdParamSchema, 'params'),
  rateLimitMiddleware,
  taskController.deleteTask
);

/**
 * @swagger
 * /api/tasks/{id}/assign:
 *   post:
 *     summary: Assign task to user
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AssignTaskRequest'
 *     responses:
 *       200:
 *         description: Task assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Task'
 *                 message:
 *                   type: string
 *                   example: Task assigned successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized to assign this task
 *       404:
 *         description: Task not found
 *       409:
 *         description: Cannot assign completed task
 */
router.post('/:id/assign',
  ...authMiddleware.requireTaskManagement,
  validateSchema(taskIdParamSchema, 'params'),
  validateSchema(assignTaskSchema, 'body'),
  rateLimitMiddleware,
  taskController.assignTask
);

/**
 * @swagger
 * /api/tasks/{id}/complete:
 *   post:
 *     summary: Complete task and award points
 *     tags: [Tasks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Task ID
 *     responses:
 *       200:
 *         description: Task completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskCompletionResponse'
 *             examples:
 *               task_completed:
 *                 summary: Successful task completion
 *                 value:
 *                   success: true
 *                   data:
 *                     task:
 *                       id: "task_123"
 *                       title: "Complete Training Module"
 *                       status: "completed"
 *                       pointsReward: 150
 *                       completedAt: "2025-01-30T15:30:00Z"
 *                     pointsAwarded: 150
 *                     message: "Task completed! You earned 150 points."
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Not authorized to complete this task
 *       404:
 *         description: Task not found
 *       409:
 *         description: Task is already completed or cancelled
 */
router.post('/:id/complete',
  ...authMiddleware.requireAuth,
  validateSchema(taskIdParamSchema, 'params'),
  rateLimitMiddleware,
  taskController.completeTask
);

export default router;