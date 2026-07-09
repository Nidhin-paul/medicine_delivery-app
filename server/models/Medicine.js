const mongoose = require('mongoose');

const MedicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a medicine name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Please add a description']
  },
  price: {
    type: Number,
    required: [true, 'Please add a price'],
    min: [0, 'Price must be a positive number']
  },
  offerPrice: {
    type: Number,
    min: [0, 'Offer price must be a positive number']
  },
  stock: {
    type: Number,
    required: [true, 'Please add stock quantity'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    enum: [
      'Pain Relief',
      'Cold & Flu',
      'Allergy',
      'Digestive Health',
      'Vitamins & Supplements',
      'First Aid',
      'Skin Care',
      'Baby Care',
      'Personal Care',
      'Diabetes Care',
      'Wellness',
      'Others'
    ]
  },
  manufacturer: {
    type: String,
    required: [true, 'Please add a manufacturer']
  },
  expiryDate: {
    type: Date,
    required: [true, 'Please add an expiry date']
  },
  prescriptionRequired: {
    type: Boolean,
    default: false
  },
  image: {
    type: String,
    default: 'no-photo.jpg'
  },
  rating: {
    type: Number,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  numReviews: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Create a text index for search functionality
MedicineSchema.index({ name: 'text', description: 'text' });

module.exports = mongoose.model('Medicine', MedicineSchema);
