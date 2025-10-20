/**
 * Upload Middleware
 * Handles file upload configuration using Multer
 * Uses memory storage for Alibaba Cloud OSS integration
 */

import multer from 'multer';
import config from '../config';

// Configure memory storage for OSS integration
const storage = multer.memoryStorage();

// File filter
const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Get allowed file types from config
  const allowedTypes = config.allowedFileTypes || [
    'image/*',
    'video/*',
    'audio/*',
    'application/pdf',
    'text/*',
    '.docx',
    '.xlsx',
    '.pptx'
  ];

  // Check if file type is allowed
  let isAllowed = false;
  
  for (const type of allowedTypes) {
    if (type.startsWith('.')) {
      // Extension check
      if (file.originalname.toLowerCase().endsWith(type)) {
        isAllowed = true;
        break;
      }
    } else if (type.includes('*')) {
      // MIME type pattern check
      const pattern = type.replace('*', '.*');
      const regex = new RegExp(`^${pattern}$`);
      if (regex.test(file.mimetype)) {
        isAllowed = true;
        break;
      }
    } else {
      // Exact MIME type check
      if (file.mimetype === type) {
        isAllowed = true;
        break;
      }
    }
  }

  if (isAllowed) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`));
  }
};

// Create multer instance
export const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.maxFileSize || 104857600, // 100MB default
    files: config.maxFilesPerUpload || 10
  },
  fileFilter: fileFilter
});

// Avatar-specific upload configuration
export const avatarUpload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB for avatars
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, GIF and WebP are allowed for avatars.'));
    }
  }
});

// Note: No cleanup needed for memory storage - files are processed immediately