/**
 * Task Service
 * 
 * Handles task management business logic including CRUD operations,
 * task assignment, completion tracking, and points integration
 */

import { PrismaClient } from '../../prisma/generated/client';
import { logger, withPerformanceLogging } from '../utils/logger';
import { POINTS_CONSTANTS } from '../config';
import { pointsService } from './points.service';
import { ValidationError, ConflictError, NotFoundError, AuthorizationError } from '../middleware/error.middleware';

// Initialize Prisma client
const prisma = new PrismaClient();

/**
 * Task interfaces
 */
export interface Task {
  id: string;
  title: string;
  description: string | null;
  categoryId: string | null;
  organizationId: string | null;
  createdBy: string;
  assignedTo: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  pointsReward: number;
  dueDate: Date | null;
  completedAt: Date | null;
  completedBy: string | null;
  metadata: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTaskData {
  title: string;
  description?: string;
  categoryId?: string;
  organizationId?: string;
  assignedTo?: string;
  priority?: TaskPriority;
  pointsReward?: number;
  dueDate?: Date;
  metadata?: any;
}

export interface UpdateTaskData {
  title?: string;
  description?: string;
  categoryId?: string;
  assignedTo?: string;
  priority?: TaskPriority;
  pointsReward?: number;
  dueDate?: Date;
  metadata?: any;
}

export interface TaskFilterOptions {
  status?: TaskStatus;
  priority?: TaskPriority;
  categoryId?: string;
  assignedTo?: string;
  createdBy?: string;
  organizationId?: string;
  dueDateFrom?: Date;
  dueDateTo?: Date;
  limit?: number;
  offset?: number;
  sortBy?: 'createdAt' | 'dueDate' | 'priority' | 'status';
  sortOrder?: 'asc' | 'desc';
}

export interface TaskCompletionResult {
  task: Task;
  pointsAwarded: number;
  transaction: any;
}

export interface TaskStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  completionRate: number;
  averageCompletionTime: number; // in hours
  totalPointsAwarded: number;
}

export enum TaskStatus {
  DRAFT = 'draft',
  PENDING = 'pending', 
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium', 
  HIGH = 'high',
  CRITICAL = 'critical'
}

/**
 * Task Service Class
 */
export class TaskService {
  /**
   * Create a new task
   */
  async createTask(data: CreateTaskData, createdBy: string, organizationId?: string): Promise<Task> {
    return withPerformanceLogging('create_task', async () => {
      // Validate task data
      this.validateTaskData(data);

      // Set default values
      const taskData = {
        title: data.title,
        description: data.description || null,
        categoryId: data.categoryId || null,
        organizationId: organizationId || null,
        createdBy,
        assignedTo: data.assignedTo || null,
        status: TaskStatus.PENDING,
        priority: data.priority || TaskPriority.MEDIUM,
        pointsReward: data.pointsReward || this.calculateDefaultPoints(data.priority || TaskPriority.MEDIUM),
        dueDate: data.dueDate || null,
        metadata: data.metadata || null
      };

      const task = await prisma.tasks.create({
        data: taskData
      });

      logger.info('Task created successfully', {
        taskId: task.id,
        title: task.title,
        createdBy,
        organizationId,
        pointsReward: task.pointsReward
      });

      return this.mapPrismaTaskToTask(task);
    }, { createdBy, organizationId, title: data.title });
  }

  /**
   * Get task by ID
   */
  async getTaskById(taskId: string, userId: string, organizationId?: string): Promise<Task> {
    return withPerformanceLogging('get_task_by_id', async () => {
      const task = await prisma.tasks.findFirst({
        where: {
          id: taskId,
          organizationId: organizationId || null
        }
      });

      if (!task) {
        throw new NotFoundError('Task not found');
      }

      // Check if user has access to this task
      if (!this.hasTaskAccess(task, userId)) {
        throw new AuthorizationError('Access denied to this task');
      }

      return this.mapPrismaTaskToTask(task);
    }, { taskId, userId, organizationId });
  }

  /**
   * List tasks with filtering
   */
  async listTasks(
    options: TaskFilterOptions, 
    userId: string, 
    organizationId?: string
  ): Promise<{ tasks: Task[]; total: number }> {
    return withPerformanceLogging('list_tasks', async () => {
      const maxLimit = Math.min(options.limit || 50, 100);
      const offset = options.offset || 0;

      // Build where clause
      const where: any = {
        organizationId: organizationId || null
      };

      // Add filters
      if (options.status) where.status = options.status;
      if (options.priority) where.priority = options.priority;
      if (options.categoryId) where.categoryId = options.categoryId;
      if (options.assignedTo) where.assignedTo = options.assignedTo;
      if (options.createdBy) where.createdBy = options.createdBy;

      // Date range filter
      if (options.dueDateFrom || options.dueDateTo) {
        where.dueDate = {};
        if (options.dueDateFrom) where.dueDate.gte = options.dueDateFrom;
        if (options.dueDateTo) where.dueDate.lte = options.dueDateTo;
      }

      // Build order by
      const orderBy: any = {};
      const sortBy = options.sortBy || 'createdAt';
      const sortOrder = options.sortOrder || 'desc';
      orderBy[sortBy] = sortOrder;

      const tasks = await prisma.tasks.findMany({
        where,
        orderBy,
        skip: offset,
        take: maxLimit
      });

      // Filter tasks based on user access
      const accessibleTasks = tasks.filter((task: any) => this.hasTaskAccess(task, userId));
      const total = accessibleTasks.length;

      return {
        tasks: accessibleTasks.map((task: any) => this.mapPrismaTaskToTask(task)),
        total
      };
    }, { userId, organizationId, ...options });
  }

  /**
   * Update task
   */
  async updateTask(
    taskId: string, 
    data: UpdateTaskData, 
    userId: string, 
    organizationId?: string
  ): Promise<Task> {
    return withPerformanceLogging('update_task', async () => {
      // Get existing task
      const existingTask = await this.getTaskById(taskId, userId, organizationId);

      // Check if user can update this task
      if (!this.canUpdateTask(existingTask, userId)) {
        throw new AuthorizationError('Not authorized to update this task');
      }

      // Validate update data
      if (data.pointsReward !== undefined) {
        this.validatePointsReward(data.pointsReward);
      }

      // Build update data
      const updateData: any = {};
      if (data.title !== undefined) updateData.title = data.title;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;
      if (data.assignedTo !== undefined) updateData.assignedTo = data.assignedTo;
      if (data.priority !== undefined) updateData.priority = data.priority;
      if (data.pointsReward !== undefined) updateData.pointsReward = data.pointsReward;
      if (data.dueDate !== undefined) updateData.dueDate = data.dueDate;
      if (data.metadata !== undefined) updateData.metadata = data.metadata;

      const updatedTask = await prisma.tasks.update({
        where: { id: taskId },
        data: updateData
      });

      logger.info('Task updated successfully', {
        taskId,
        updatedBy: userId, 
        changes: Object.keys(updateData)
      });

      return this.mapPrismaTaskToTask(updatedTask);
    }, { taskId, userId, organizationId });
  }

  /**
   * Assign task to user
   */
  async assignTask(
    taskId: string, 
    assignToUserId: string, 
    assignedBy: string, 
    organizationId?: string
  ): Promise<Task> {
    return withPerformanceLogging('assign_task', async () => {
      const task = await this.getTaskById(taskId, assignedBy, organizationId);

      // Check if user can assign this task
      if (!this.canAssignTask(task, assignedBy)) {
        throw new AuthorizationError('Not authorized to assign this task');
      }

      // Validate assignment
      if (task.status === TaskStatus.COMPLETED) {
        throw new ConflictError('Cannot assign completed task');
      }

      const updatedTask = await prisma.tasks.update({
        where: { id: taskId },
        data: {
          assignedTo: assignToUserId,
          status: TaskStatus.IN_PROGRESS
        }
      });

      logger.info('Task assigned successfully', {
        taskId,
        assignedTo: assignToUserId,
        assignedBy,
        organizationId
      });

      return this.mapPrismaTaskToTask(updatedTask);
    }, { taskId, assignToUserId, assignedBy, organizationId });
  }

  /**
   * Complete task and award points
   */
  async completeTask(
    taskId: string, 
    completedBy: string, 
    organizationId?: string
  ): Promise<TaskCompletionResult> {
    return withPerformanceLogging('complete_task', async () => {
      return await prisma.$transaction(async (tx: any) => {
        const task = await tx.tasks.findFirst({
          where: {
            id: taskId,
            organizationId: organizationId || null
          }
        });

        if (!task) {
          throw new NotFoundError('Task not found');
        }

        // Validate task completion
        if (task.status === TaskStatus.COMPLETED) {
          throw new ConflictError('Task is already completed');
        }

        if (task.status === TaskStatus.CANCELLED) {
          throw new ConflictError('Cannot complete cancelled task');
        }

        // Check authorization
        if (!this.canCompleteTask(task, completedBy)) {
          throw new AuthorizationError('Not authorized to complete this task');
        }

        // Update task status
        const completedTask = await tx.tasks.update({
          where: { id: taskId },
          data: {
            status: TaskStatus.COMPLETED,
            completedAt: new Date(),
            completedBy
          }
        });

        // Award points for task completion
        const transaction = await pointsService.processTransaction({
          userId: completedBy,
          transactionType: POINTS_CONSTANTS.TRANSACTION_TYPES.EARNED,
          amount: task.pointsReward,
          sourceType: POINTS_CONSTANTS.SOURCE_TYPES.TASK,
          sourceId: taskId,
          description: `Task completion: ${task.title}`,
          metadata: {
            taskId: task.id,
            taskTitle: task.title,
            taskCategory: task.categoryId,
            completionDate: new Date().toISOString()
          },
          ...(organizationId && { organizationId }),
          isReversible: true
        });

        logger.info('Task completed successfully', {
          taskId,
          completedBy,
          pointsAwarded: task.pointsReward,
          organizationId
        });

        return {
          task: this.mapPrismaTaskToTask(completedTask),
          pointsAwarded: task.pointsReward,
          transaction
        };
      });
    }, { taskId, completedBy, organizationId });
  }

  /**
   * Delete task
   */
  async deleteTask(taskId: string, userId: string, organizationId?: string): Promise<void> {
    return withPerformanceLogging('delete_task', async () => {
      const task = await this.getTaskById(taskId, userId, organizationId);

      // Check authorization
      if (!this.canDeleteTask(task, userId)) {
        throw new AuthorizationError('Not authorized to delete this task');
      }

      // Cannot delete completed tasks (for audit trail)
      if (task.status === TaskStatus.COMPLETED) {
        throw new ConflictError('Cannot delete completed task');
      }

      await prisma.tasks.delete({
        where: { id: taskId }
      });

      logger.info('Task deleted successfully', {
        taskId,
        deletedBy: userId,
        organizationId
      });
    }, { taskId, userId, organizationId });
  }

  /**
   * Get task statistics
   */
  async getTaskStats(
    organizationId?: string, 
    userId?: string, 
    dateFrom?: Date, 
    dateTo?: Date
  ): Promise<TaskStats> {
    return withPerformanceLogging('get_task_stats', async () => {
      const where: any = {
        organizationId: organizationId || null
      };

      if (userId) {
        where.OR = [
          { createdBy: userId },
          { assignedTo: userId }
        ];
      }

      if (dateFrom || dateTo) {
        where.createdAt = {};
        if (dateFrom) where.createdAt.gte = dateFrom;
        if (dateTo) where.createdAt.lte = dateTo;
      }

      const [
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        completedTasksData
      ] = await Promise.all([
        prisma.tasks.count({ where }),
        prisma.tasks.count({ where: { ...where, status: TaskStatus.COMPLETED } }),
        prisma.tasks.count({ where: { ...where, status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] } } }),
        prisma.tasks.count({
          where: {
            ...where,
            status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
            dueDate: { lt: new Date() }
          }
        }),
        prisma.tasks.findMany({
          where: { ...where, status: TaskStatus.COMPLETED },
          select: {
            createdAt: true,
            completedAt: true,
            pointsReward: true
          }
        })
      ]);

      // Calculate completion rate
      const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

      // Calculate average completion time
      let averageCompletionTime = 0;
      if (completedTasksData.length > 0) {
        const totalCompletionTime = completedTasksData.reduce((sum: number, task: any) => {
          if (task.completedAt && task.createdAt) {
            return sum + (task.completedAt.getTime() - task.createdAt.getTime());
          }
          return sum;
        }, 0);
        averageCompletionTime = totalCompletionTime / completedTasksData.length / (1000 * 60 * 60); // Convert to hours
      }

      // Calculate total points awarded
      const totalPointsAwarded = completedTasksData.reduce((sum: number, task: any) => sum + task.pointsReward, 0);

      return {
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        completionRate: Math.round(completionRate * 100) / 100,
        averageCompletionTime: Math.round(averageCompletionTime * 100) / 100,
        totalPointsAwarded
      };
    }, { organizationId, userId });
  }

  /**
   * Private helper methods
   */
  private validateTaskData(data: CreateTaskData): void {
    if (!data.title || data.title.trim().length === 0) {
      throw new ValidationError('Task title is required');
    }

    if (data.title.length > 200) {
      throw new ValidationError('Task title cannot exceed 200 characters');
    }

    if (data.description && data.description.length > 2000) {
      throw new ValidationError('Task description cannot exceed 2000 characters');
    }

    if (data.pointsReward !== undefined) {
      this.validatePointsReward(data.pointsReward);
    }
  }

  private validatePointsReward(points: number): void {
    if (points < POINTS_CONSTANTS.MIN_TASK_POINTS || points > POINTS_CONSTANTS.MAX_TASK_POINTS) {
      throw new ValidationError(
        `Points reward must be between ${POINTS_CONSTANTS.MIN_TASK_POINTS} and ${POINTS_CONSTANTS.MAX_TASK_POINTS}`
      );
    }
  }

  private calculateDefaultPoints(priority: TaskPriority): number {
    switch (priority) {
      case TaskPriority.LOW: return 50;
      case TaskPriority.MEDIUM: return 100;
      case TaskPriority.HIGH: return 200;
      case TaskPriority.CRITICAL: return 500;
      default: return 100;
    }
  }

  private hasTaskAccess(task: any, userId: string): boolean {
    // User has access if they created the task, are assigned to it, or it's in their organization
    return task.createdBy === userId || task.assignedTo === userId;
  }

  private canUpdateTask(task: Task, userId: string): boolean {
    // Only task creator can update task
    return task.createdBy === userId;
  }

  private canAssignTask(task: Task, userId: string): boolean {
    // Only task creator can assign task
    return task.createdBy === userId;
  }

  private canCompleteTask(task: any, userId: string): boolean {
    // Only assigned user or task creator can complete task
    return task.assignedTo === userId || task.createdBy === userId;
  }

  private canDeleteTask(task: Task, userId: string): boolean {
    // Only task creator can delete task
    return task.createdBy === userId;
  }

  private mapPrismaTaskToTask(prismaTask: any): Task {
    return {
      id: prismaTask.id,
      title: prismaTask.title,
      description: prismaTask.description,
      categoryId: prismaTask.categoryId,
      organizationId: prismaTask.organizationId,
      createdBy: prismaTask.createdBy,
      assignedTo: prismaTask.assignedTo,
      status: prismaTask.status as TaskStatus,
      priority: prismaTask.priority as TaskPriority,
      pointsReward: prismaTask.pointsReward,
      dueDate: prismaTask.dueDate,
      completedAt: prismaTask.completedAt,
      completedBy: prismaTask.completedBy,
      metadata: prismaTask.metadata,
      createdAt: prismaTask.createdAt,
      updatedAt: prismaTask.updatedAt
    };
  }
}

// Export singleton instance
export const taskService = new TaskService();
export default taskService;