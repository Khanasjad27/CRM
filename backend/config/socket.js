let io;

export const initSocket = (socketIoInstance) => {
  io = socketIoInstance;
  
  io.on('connection', (socket) => {
    console.log(`User connected to Socket.io: ${socket.id}`);
    
    // Join a room based on the user's ID
    socket.on('join', (userId) => {
      socket.join(userId);
      console.log(`Socket ${socket.id} joined user room: ${userId}`);
    });
    
    socket.on('disconnect', () => {
      console.log(`User disconnected from Socket.io: ${socket.id}`);
    });
  });
};

export const getIO = () => {
  return io;
};

export const sendRealtimeNotification = (userId, notification) => {
  if (io) {
    io.to(userId.toString()).emit('notification', notification);
  }
};
