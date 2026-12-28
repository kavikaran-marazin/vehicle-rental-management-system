import { jest } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'vehicle-test-secret';

const mockVehicle = {
    create: jest.fn(),
    find: jest.fn(),
    findById: jest.fn(),
    findByIdAndUpdate: jest.fn(),
    findByIdAndDelete: jest.fn()
};

const mockUser = {
    findById: jest.fn()
};

jest.unstable_mockModule('../src/models/Vehicle.js', () => ({
    default: mockVehicle
}));

jest.unstable_mockModule('../src/models/User.js', () => ({
    default: mockUser
}));

const { default: app } = await import('../src/app.js');

const validVehicle = {
    registrationNumber: 'ABC-1234',
    category: 'sedan',
    make: 'Toyota',
    model: 'Corolla',
    seats: 5,
    transmission: 'automatic',
    fuelType: 'hybrid',
    rentalPrice: 45,
    status: 'available',
    images: ['https://example.com/corolla.jpg']
};

const vehicleId = '507f1f77bcf86cd799439011';

const storedVehicle = {
    _id: vehicleId,
    ...validVehicle,
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z'
};

const tokenFor = (role) => {
    mockUser.findById.mockResolvedValue({ _id: '507f191e810c19729de860ea', role });
    return jwt.sign({ sub: '507f191e810c19729de860ea', role }, process.env.JWT_SECRET);
};

const authorize = (role) => ({ Authorization: `Bearer ${tokenFor(role)}` });

describe('Vehicle Management API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('adds a vehicle with valid data', async () => {
        mockVehicle.create.mockResolvedValue(storedVehicle);

        const response = await request(app)
            .post('/api/vehicles')
            .set(authorize('admin'))
            .send(validVehicle);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('Vehicle created successfully');
        expect(response.body.data.registrationNumber).toBe('ABC-1234');
    });

    test('rejects invalid vehicle data', async () => {
        const response = await request(app)
            .post('/api/vehicles')
            .set(authorize('staff'))
            .send({
                registrationNumber: 'A',
                category: 'motorcycle',
                make: '',
                model: '',
                seats: 0,
                transmission: 'manual-transmission',
                fuelType: 'unknown',
                rentalPrice: -1,
                status: 'unknown'
            });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe('Validation failed');
        expect(mockVehicle.create).not.toHaveBeenCalled();
    });

    test('prevents duplicate registration numbers', async () => {
        const duplicateError = new Error('Duplicate registration number');
        duplicateError.code = 11000;
        duplicateError.keyValue = { registrationNumber: 'ABC-1234' };
        mockVehicle.create.mockRejectedValue(duplicateError);

        const response = await request(app)
            .post('/api/vehicles')
            .set(authorize('admin'))
            .send(validVehicle);

        expect(response.status).toBe(409);
        expect(response.body).toEqual({
            success: false,
            message: 'registrationNumber already exists',
            data: null
        });
    });

    test('gets all vehicles', async () => {
        mockVehicle.find.mockReturnValue({
            sort: jest.fn().mockResolvedValue([storedVehicle])
        });

        const response = await request(app).get('/api/vehicles');

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toHaveLength(1);
        expect(mockVehicle.find).toHaveBeenCalledWith({});
    });

    test('gets a vehicle by ID', async () => {
        mockVehicle.findById.mockResolvedValue(storedVehicle);

        const response = await request(app).get(`/api/vehicles/${vehicleId}`);

        expect(response.status).toBe(200);
        expect(response.body.data._id).toBe(vehicleId);
    });

    test('returns 404 when a vehicle ID does not exist', async () => {
        mockVehicle.findById.mockResolvedValue(null);

        const response = await request(app).get(`/api/vehicles/${vehicleId}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe('Vehicle not found');
    });

    test('updates a vehicle', async () => {
        const updatedVehicle = { ...storedVehicle, rentalPrice: 60 };
        mockVehicle.findByIdAndUpdate.mockResolvedValue(updatedVehicle);

        const response = await request(app)
            .patch(`/api/vehicles/${vehicleId}`)
            .set(authorize('staff'))
            .send({ rentalPrice: 60 });

        expect(response.status).toBe(200);
        expect(response.body.message).toBe('Vehicle updated successfully');
        expect(response.body.data.rentalPrice).toBe(60);
        expect(mockVehicle.findByIdAndUpdate).toHaveBeenCalledWith(
            vehicleId,
            { rentalPrice: 60 },
            { new: true, runValidators: true }
        );
    });

    test('deactivates a vehicle as admin', async () => {
        const inactiveVehicle = { ...storedVehicle, status: 'inactive' };
        mockVehicle.findByIdAndUpdate.mockResolvedValue(inactiveVehicle);

        const response = await request(app)
            .delete(`/api/vehicles/${vehicleId}`)
            .set(authorize('admin'));

        expect(response.status).toBe(200);
        expect(response.body.message).toBe('Vehicle deactivated successfully');
        expect(mockVehicle.findByIdAndUpdate).toHaveBeenCalledWith(
            vehicleId,
            { status: 'inactive' },
            { new: true, runValidators: true }
        );
    });

    test('searches by make or model', async () => {
        mockVehicle.find.mockReturnValue({
            sort: jest.fn().mockResolvedValue([storedVehicle])
        });

        const response = await request(app).get('/api/vehicles?search=toyota');

        expect(response.status).toBe(200);
        const filter = mockVehicle.find.mock.calls[0][0];
        expect(filter.$or).toHaveLength(2);
        expect(filter.$or[0].make).toBeInstanceOf(RegExp);
        expect(filter.$or[1].model).toBeInstanceOf(RegExp);
    });

    test('combines category, transmission, fuel type, and status filters', async () => {
        mockVehicle.find.mockReturnValue({
            sort: jest.fn().mockResolvedValue([storedVehicle])
        });

        const response = await request(app).get(
            '/api/vehicles?category=sedan&transmission=automatic&fuelType=hybrid&status=available'
        );

        expect(response.status).toBe(200);
        expect(mockVehicle.find).toHaveBeenCalledWith({
            category: 'sedan',
            transmission: 'automatic',
            fuelType: 'hybrid',
            status: 'available'
        });
    });

    test('rejects unknown vehicle fields', async () => {
        const response = await request(app)
            .post('/api/vehicles')
            .set(authorize('admin'))
            .send({ ...validVehicle, unexpectedField: 'value' });

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Validation failed');
        expect(response.body.errors[0].msg).toContain('Unknown field(s)');
        expect(mockVehicle.create).not.toHaveBeenCalled();
    });

    test('rejects invalid search and filter values', async () => {
        const response = await request(app).get(
            '/api/vehicles?category=truck&transmission=semi-auto&fuelType=coal&status=missing'
        );

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Validation failed');
    });

    test('requires authentication for protected operations', async () => {
        const response = await request(app)
            .post('/api/vehicles')
            .send(validVehicle);

        expect(response.status).toBe(401);
        expect(response.body.message).toBe('Authentication required');
    });

    test('rejects customer role from creating vehicles', async () => {
        const response = await request(app)
            .post('/api/vehicles')
            .set(authorize('customer'))
            .send(validVehicle);

        expect(response.status).toBe(403);
        expect(response.body.message).toBe('You are not authorised to perform this action');
    });

    test('rejects staff role from deleting vehicles', async () => {
        const response = await request(app)
            .delete(`/api/vehicles/${vehicleId}`)
            .set(authorize('staff'));

        expect(response.status).toBe(403);
    });

    test('handles unavailable vehicle status', async () => {
        const unavailableVehicle = { ...storedVehicle, status: 'maintenance' };
        mockVehicle.find.mockReturnValue({
            sort: jest.fn().mockResolvedValue([unavailableVehicle])
        });

        const response = await request(app).get('/api/vehicles?status=maintenance');

        expect(response.status).toBe(200);
        expect(response.body.data[0].status).toBe('maintenance');
        expect(mockVehicle.find).toHaveBeenCalledWith({ status: 'maintenance' });
    });
});
