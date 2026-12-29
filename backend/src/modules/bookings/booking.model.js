import mongoose from 'mongoose';

const statuses = ['pending', 'approved', 'rejected', 'cancelled', 'completed', 'expired'];

// one vehicle inside a booking
const itemSchema = new mongoose.Schema({
  vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  rentalType: { type: String, enum: ['daily'], default: 'daily' },
  itemStatus: { type: String, enum: statuses, default: 'pending' },
  price: { type: Number, required: true },
  holdExpiresAt: { type: Date, default: null },
});

const bookingSchema = new mongoose.Schema(
  {
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    bookingItems: [itemSchema],
    overallStatus: { type: String, enum: [...statuses, 'partially_approved'], default: 'pending' },
    totalAmount: { type: Number, default: 0 },
  },
  { timestamps: true, optimisticConcurrency: true }
);

export default mongoose.model('Booking', bookingSchema);