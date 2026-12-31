import { describe, test, expect, jest, beforeEach, afterEach } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import bookingRoutes from '../src/modules/bookings/booking.routes.js';
import errorMiddleware from '../src/middleware/errorMiddleware.js';
import Booking from '../src/modules/bookings/booking.model.js';
import User from '../src/modules/users/user.model.js';
import Vehicle from '../src/modules/vehicles/Vehicle.js';

const app = express();
app.use(express.json());
app.use('/api/bookings', bookingRoutes);
app.use(errorMiddleware);

process.env.JWT_SECRET = 'test-secret';
const userId = '665000000000000000000001';
const vehicleId = '665000000000000000000002';
const token = `Bearer ${jwt.sign({ sub: userId }, 'test-secret')}`;

const book = (startDate, endDate) =>
  request(app)
    .post('/api/bookings')
    .set('Authorization', token)
    .send({ bookingItems: [{ vehicleId, startDate, endDate }] });

beforeEach(() => {
  jest.spyOn(User, 'findById').mockResolvedValue({ _id: userId, role: 'customer' });
  jest.spyOn(Booking, 'find').mockResolvedValue([]);
});
afterEach(() => jest.restoreAllMocks());

describe('booking requests', () => {
  test('rejects a request without a token', async () => {
    const res = await request(app).post('/api/bookings').send({});
    expect(res.status).toBe(401);
  });

  test('does not let a customer view all bookings', async () => {
    const res = await request(app).get('/api/bookings').set('Authorization', token);
    expect(res.status).toBe(403);
  });

  test('rejects an end date before the start date', async () => {
    const res = await book('2030-01-05T09:00:00Z', '2030-01-01T09:00:00Z');
    expect(res.status).toBe(400);
  });

  test('refuses a vehicle that is already booked', async () => {
    jest.spyOn(Booking, 'exists').mockResolvedValueOnce(null).mockResolvedValueOnce({ _id: 'x' });
    jest.spyOn(Vehicle, 'findById').mockResolvedValue({ _id: vehicleId, status: 'available', rentalPrice: 5000 });
    const res = await book('2030-01-01T09:00:00Z', '2030-01-03T09:00:00Z');
    expect(res.status).toBe(409);
  });

  test('cancels a pending booking', async () => {
    const booking = {
      customerId: userId,
      bookingItems: [{ itemStatus: 'pending', price: 10000 }],
      save() { return this; },
    };
    jest.spyOn(Booking, 'findById').mockResolvedValue(booking);
    const res = await request(app)
      .post(`/api/bookings/${vehicleId}/cancel`)
      .set('Authorization', token);
    expect(res.status).toBe(200);
    expect(booking.overallStatus).toBe('cancelled');
  });
});