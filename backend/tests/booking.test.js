import { describe, test, expect } from '@jest/globals';
import { updateSummary } from '../src/modules/bookings/booking.controller.js';

describe('booking status', () => {
  test('approved and rejected gives partially approved', () => {
    const booking = {
      bookingItems: [
        { itemStatus: 'approved', price: 12000 },
        { itemStatus: 'rejected', price: 0 },
      ],
    };
    updateSummary(booking);
    expect(booking.overallStatus).toBe('partially_approved');
    expect(booking.totalAmount).toBe(12000);
  });

  test('pending item keeps the booking pending', () => {
    const booking = { bookingItems: [{ itemStatus: 'pending', price: 10000 }] };
    updateSummary(booking);
    expect(booking.overallStatus).toBe('pending');
    expect(booking.totalAmount).toBe(10000);
  });

  test('cancelled booking has a total of 0', () => {
    const booking = { bookingItems: [{ itemStatus: 'cancelled', price: 10000 }] };
    updateSummary(booking);
    expect(booking.overallStatus).toBe('cancelled');
    expect(booking.totalAmount).toBe(0);
  });
});