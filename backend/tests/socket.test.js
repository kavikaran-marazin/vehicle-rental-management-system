import http from "node:http";
import { jest } from "@jest/globals";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "socket-test-secret";

const mockUser = {
  findById: jest.fn(),
};

jest.unstable_mockModule("../src/modules/users/user.model.js", () => ({
  default: mockUser,
}));

const {
  SOCKET_EVENTS,
  authenticateSocket,
  initSocket,
  getIO,
  emitToUser,
  emitToRoles,
} = await import("../src/config/socket.js");

describe("Socket.IO configuration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("defines the planned API contract event names", () => {
    expect(SOCKET_EVENTS).toEqual({
      BOOKING_STATUS_UPDATED: "booking:statusUpdated",
      VERIFICATION_STATUS_UPDATED: "verification:statusUpdated",
      NOTIFICATION_NEW: "notification:new",
      TRACKING_LOCATION_UPDATED: "tracking:locationUpdated",
    });
  });

  test("rejects socket connections without a token", async () => {
    const next = jest.fn();
    await authenticateSocket({ handshake: { auth: {}, headers: {} } }, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(next.mock.calls[0][0].message).toBe("Authentication required");
  });

  test("rejects socket connections with an invalid token", async () => {
    const next = jest.fn();
    await authenticateSocket(
      { handshake: { auth: { token: "invalid.jwt.token" }, headers: {} } },
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(next.mock.calls[0][0].message).toBe("Invalid or expired authentication token");
  });

  test("authenticates valid JWT and attaches user to socket", async () => {
    const fakeUser = { _id: "507f191e810c19729de860ea", role: "customer" };
    mockUser.findById.mockResolvedValue(fakeUser);
    const token = jwt.sign({ sub: fakeUser._id }, process.env.JWT_SECRET);
    const socket = { handshake: { auth: { token }, headers: {} } };
    const next = jest.fn();

    await authenticateSocket(socket, next);

    expect(mockUser.findById).toHaveBeenCalledWith(fakeUser._id);
    expect(socket.user).toEqual(fakeUser);
    expect(next).toHaveBeenCalledWith();
  });

  test("initializes Socket.IO server and emits to user and role rooms", async () => {
    const server = http.createServer();
    const io = initSocket(server);

    expect(getIO()).toBe(io);
    expect(emitToUser("user-123", SOCKET_EVENTS.NOTIFICATION_NEW, { id: 1 })).toBe(true);
    expect(emitToRoles(["admin", "staff"], SOCKET_EVENTS.BOOKING_STATUS_UPDATED, { status: "approved" })).toBe(true);

    await io.close();
  });
});
