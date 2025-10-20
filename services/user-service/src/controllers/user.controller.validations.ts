// ============================================================================
// USER CONTROLLER VALIDATION RULES
// ============================================================================

import { body, param } from 'express-validator';

// ============================================================================
// PROFILE VALIDATIONS
// ============================================================================

export const createUserProfileValidation = [
  body('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required'),
  body('firstName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('First name must be max 50 characters'),
  body('lastName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('Last name must be max 50 characters'),
  body('organizationId')
    .optional()
    .isString()
    .withMessage('Organization ID must be a string')
];

export const updateUserProfileValidation = [
  param('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required'),
  body('firstName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('First name must be max 50 characters'),
  body('lastName')
    .optional()
    .isLength({ min: 1, max: 50 })
    .trim()
    .withMessage('Last name must be max 50 characters'),
  body('displayName')
    .optional()
    .isLength({ min: 1, max: 100 })
    .trim()
    .withMessage('Display name must be max 100 characters'),
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .trim()
    .withMessage('Bio must be max 500 characters'),
  body('phone')
    .optional()
    .isLength({ max: 20 })
    .trim()
    .withMessage('Phone must be max 20 characters'),
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Date of birth must be a valid date'),
  body('address')
    .optional()
    .isLength({ max: 200 })
    .trim()
    .withMessage('Address must be max 200 characters'),
  body('city')
    .optional()
    .isLength({ max: 100 })
    .trim()
    .withMessage('City must be max 100 characters'),
  body('country')
    .optional()
    .isLength({ max: 100 })
    .trim()
    .withMessage('Country must be max 100 characters'),
  body('timezone')
    .optional()
    .isLength({ max: 50 })
    .trim()
    .withMessage('Timezone must be max 50 characters'),
  body('language')
    .optional()
    .isLength({ max: 10 })
    .trim()
    .withMessage('Language must be max 10 characters'),
  body('preferences')
    .optional()
    .isObject()
    .withMessage('Preferences must be an object')
];

export const getUserProfileValidation = [
  param('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required')
];

// ============================================================================
// ROLE VALIDATIONS
// ============================================================================

export const assignRoleValidation = [
  body('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required'),
  body('roleId')
    .isString()
    .notEmpty()
    .withMessage('Role ID is required'),
  body('assignedBy')
    .optional({ nullable: true })
    .isString()
    .withMessage('Assigned by must be a string'),
  body('organizationId')
    .optional()
    .isString()
    .withMessage('Organization ID must be a string')
];

export const getUserRolesValidation = [
  param('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required')
];

export const getUserPermissionsValidation = [
  param('userId')
    .isString()
    .notEmpty()
    .withMessage('User ID is required')
];

// ============================================================================
// ORGANIZATION VALIDATIONS
// ============================================================================

export const syncOrganizationValidation = [
  body('id')
    .isString()
    .notEmpty()
    .withMessage('Organization ID is required'),
  body('name')
    .isString()
    .notEmpty()
    .isLength({ min: 1, max: 100 })
    .withMessage('Organization name is required and must be max 100 characters'),
  body('type')
    .optional()
    .isString()
    .isLength({ max: 50 })
    .withMessage('Organization type must be max 50 characters'),
  body('description')
    .optional()
    .isString()
    .isLength({ max: 500 })
    .withMessage('Description must be max 500 characters')
]; 