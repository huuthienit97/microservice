/**
 * Task Controller
 * 
 * HTTP handlers for task management endpoints
 */

import { Response, NextFunction } from 'express';
import { taskService, CreateTaskData, UpdateTaskData, TaskFilterOptions, TaskStatus, TaskPriority } from '../services/task.service';
import { AuthenticatedRequest, getUserId } from '../middleware/auth.middleware';
import { logger } from '../utils/logger';

export class TaskController {
  /**
   * Create new task
   * POST /api/tasks
   */
  async createTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      
      const taskData: CreateTaskData = {
        title: req.body.title,
        description: req.body.description,
        categoryId: req.body.categoryId,
        assignedTo: req.body.assignedTo,
        priority: req.body.priority as TaskPriority,
        pointsReward: req.body.pointsReward,
        ...(req.body.dueDate && { dueDate: new Date(req.body.dueDate) }),
        metadata: req.body.metadata
      };

      const task = await taskService.createTask(taskData, userId, organizationId);

      logger.info('Task created via API', {
        taskId: task.id,
        createdBy: userId,
        organizationId
      });

      res.status(201).json({
        success: true,
        data: task,
        message: 'Task created successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get task by ID
   * GET /api/tasks/:id
   */
  async getTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      const taskId = req.params.id;

      if (!taskId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task ID is required'
          }
        });
        return;
      }

      const task = await taskService.getTaskById(taskId, userId!, organizationId);

      res.json({
        success: true,
        data: task
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * List tasks with filtering
   * GET /api/tasks
   */
  async listTasks(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const options: TaskFilterOptions = {
        status: req.query.status as TaskStatus,
        priority: req.query.priority as TaskPriority,
        categoryId: req.query.categoryId as string,
        assignedTo: req.query.assignedTo as string,
        createdBy: req.query.createdBy as string,
        ...(req.query.dueDateFrom && { dueDateFrom: new Date(req.query.dueDateFrom as string) }),
        ...(req.query.dueDateTo && { dueDateTo: new Date(req.query.dueDateTo as string) }),
        ...(req.query.limit && { limit: parseInt(req.query.limit as string) }),
        ...(req.query.offset && { offset: parseInt(req.query.offset as string) }),
        sortBy: req.query.sortBy as 'createdAt' | 'dueDate' | 'priority' | 'status',
        sortOrder: req.query.sortOrder as 'asc' | 'desc'
      };

      const result = await taskService.listTasks(options, userId, organizationId);

      res.json({
        success: true,
        data: result.tasks,
        meta: {
          total: result.total,
          limit: options.limit || 50,
          offset: options.offset || 0
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update task
   * PUT /api/tasks/:id
   */
  async updateTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      const taskId = req.params.id;

      if (!taskId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task ID is required'
          }
        });
        return;
      }

      const updateData: UpdateTaskData = {
        title: req.body.title,
        description: req.body.description,
        categoryId: req.body.categoryId,
        assignedTo: req.body.assignedTo,
        priority: req.body.priority as TaskPriority,
        pointsReward: req.body.pointsReward,
        ...(req.body.dueDate && { dueDate: new Date(req.body.dueDate) }),
        metadata: req.body.metadata
      };

      const task = await taskService.updateTask(taskId, updateData, userId!, organizationId);

      logger.info('Task updated via API', {
        taskId,
        updatedBy: userId,
        organizationId
      });

      res.json({
        success: true,
        data: task,
        message: 'Task updated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete task
   * DELETE /api/tasks/:id
   */
  async deleteTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      const taskId = req.params.id;

      if (!taskId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task ID is required'
          }
        });
        return;
      }

      await taskService.deleteTask(taskId, userId!, organizationId);

      logger.info('Task deleted via API', {
        taskId,
        deletedBy: userId,
        organizationId
      });

      res.json({
        success: true,
        message: 'Task deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Assign task to user
   * POST /api/tasks/:id/assign
   */
  async assignTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      const taskId = req.params.id;
      const { assignedTo } = req.body;

      if (!taskId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task ID is required'
          }
        });
        return;
      }

      if (!assignedTo) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'assignedTo is required'
          }
        });
        return;
      }

      const task = await taskService.assignTask(taskId, assignedTo, userId!, organizationId);

      logger.info('Task assigned via API', {
        taskId,
        assignedTo,
        assignedBy: userId,
        organizationId
      });

      res.json({
        success: true,
        data: task,
        message: 'Task assigned successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Complete task
   * POST /api/tasks/:id/complete
   */
  async completeTask(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      const taskId = req.params.id;

      if (!taskId) {
        res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Task ID is required'
          }
        });
        return;
      }

      const result = await taskService.completeTask(taskId, userId!, organizationId);

      logger.info('Task completed via API', {
        taskId,
        completedBy: userId,
        pointsAwarded: result.pointsAwarded,
        organizationId
      });

      res.json({
        success: true,
        data: {
          task: result.task,
          pointsAwarded: result.pointsAwarded,
          message: `Task completed! You earned ${result.pointsAwarded} points.`
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get task statistics
   * GET /api/tasks/stats
   */
  async getTaskStats(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;
      
      // Parse query parameters
      const includeUserFilter = req.query.userOnly === 'true';
      const targetUserId = includeUserFilter ? userId : undefined;
      const dateFrom = req.query.dateFrom ? new Date(req.query.dateFrom as string) : undefined;
      const dateTo = req.query.dateTo ? new Date(req.query.dateTo as string) : undefined;

      const stats = await taskService.getTaskStats(organizationId, targetUserId, dateFrom, dateTo);

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's assigned tasks
   * GET /api/tasks/my-tasks
   */
  async getMyTasks(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const options: TaskFilterOptions = {
        assignedTo: userId,
        status: req.query.status as TaskStatus,
        priority: req.query.priority as TaskPriority,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sortBy: 'dueDate',
        sortOrder: 'asc'
      };

      const result = await taskService.listTasks(options, userId, organizationId);

      res.json({
        success: true,
        data: result.tasks,
        meta: {
          total: result.total,
          limit: options.limit,
          offset: options.offset
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user's created tasks
   * GET /api/tasks/created-by-me
   */
  async getCreatedTasks(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const options: TaskFilterOptions = {
        createdBy: userId,
        status: req.query.status as TaskStatus,
        priority: req.query.priority as TaskPriority,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      };

      const result = await taskService.listTasks(options, userId, organizationId);

      res.json({
        success: true,
        data: result.tasks,
        meta: {
          total: result.total,
          limit: options.limit,
          offset: options.offset
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get overdue tasks
   * GET /api/tasks/overdue
   */
  async getOverdueTasks(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = getUserId(req);
      const organizationId = req.user?.organizationId;

      const options: TaskFilterOptions = {
        dueDateTo: new Date(), // Tasks due before now
        ...(req.query.includeInProgress !== 'true' && { status: TaskStatus.PENDING }), // Only pending or include in-progress
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sortBy: 'dueDate',
        sortOrder: 'asc'
      };

      // Filter for user's tasks only
      if (req.query.assignedToMe === 'true') {
        options.assignedTo = userId;
      }

      const result = await taskService.listTasks(options, userId, organizationId);

      res.json({
        success: true,
        data: result.tasks,
        meta: {
          total: result.total,
          limit: options.limit,
          offset: options.offset
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get task priorities and statuses for reference
   * GET /api/tasks/enums
   */
  async getTaskEnums(_req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      res.json({
        success: true,
        data: {
          statuses: Object.values(TaskStatus),
          priorities: Object.values(TaskPriority),
          defaultPointsByPriority: {
            [TaskPriority.LOW]: 50,
            [TaskPriority.MEDIUM]: 100,
            [TaskPriority.HIGH]: 200,
            [TaskPriority.CRITICAL]: 500
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

// Export singleton instance
export const taskController = new TaskController();
export default taskController;