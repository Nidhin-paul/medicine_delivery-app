const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ErrorResponse = require('./errorResponse');

// Ensure upload directories exist
const uploadDirs = {
  medicines: path.join(__dirname, '../public/uploads/medicines'),
  prescriptions: path.join(__dirname, '../public/uploads/prescriptions')
};

// Create directories if they don't exist
Object.values(uploadDirs).forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Set up storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath = '';
    
    // Determine the upload path based on the file type
    if (file.fieldname === 'prescription') {
      uploadPath = uploadDirs.prescriptions;
    } else if (file.fieldname === 'image') {
      uploadPath = uploadDirs.medicines;
    } else {
      return cb(new Error('Invalid file type'), false);
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Create unique filename with timestamp and original extension
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
  }
});

// File filter for validation
const fileFilter = (req, file, cb) => {
  // Check file type
  const filetypes = /jpeg|jpg|png|pdf/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (extname && mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, JPG, PNG) and PDFs are allowed'), false);
  }
};

// Initialize upload
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
    files: 5 // Maximum of 5 files
  },
  fileFilter: fileFilter
});

// Middleware for handling file uploads
exports.upload = upload;

// Middleware for handling single file upload
exports.uploadSingle = (fieldName) => {
  return (req, res, next) => {
    upload.single(fieldName)(req, res, function (err) {
      if (err instanceof multer.MulterError) {
        // A Multer error occurred when uploading
        return next(new ErrorResponse(`File upload error: ${err.message}`, 400));
      } else if (err) {
        // An unknown error occurred
        return next(new ErrorResponse(err.message, 400));
      }
      next();
    });
  };
};

// Middleware for handling multiple file uploads
exports.uploadMultiple = (fieldName, maxCount = 5) => {
  return (req, res, next) => {
    upload.array(fieldName, maxCount)(req, res, function (err) {
      if (err instanceof multer.MulterError) {
        // A Multer error occurred when uploading
        return next(new ErrorResponse(`File upload error: ${err.message}`, 400));
      } else if (err) {
        // An unknown error occurred
        return next(new ErrorResponse(err.message, 400));
      }
      next();
    });
  };
};

// Function to delete a file
exports.deleteFile = (filePath) => {
  const fullPath = path.join(__dirname, `../public/${filePath}`);
  
  fs.unlink(fullPath, (err) => {
    if (err) {
      console.error(`Error deleting file: ${err}`);
      return false;
    }
    return true;
  });
};
