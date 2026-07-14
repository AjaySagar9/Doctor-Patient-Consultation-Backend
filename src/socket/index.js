import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';

export default (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication error'));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await prisma.user.findUnique({ where: { id: decoded.id } });
      
      if (!user) return next(new Error('Authentication error'));
      
      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id}`);

    // Join a consultation room
    socket.on('join_consultation', async (consultationId) => {
      // Verify user has access to this consultation
      const consultation = await prisma.consultation.findUnique({
        where: { id: consultationId }
      });

      if (consultation && (consultation.patientId === socket.user.id || consultation.doctorId === socket.user.id)) {
        socket.join(consultationId);
        console.log(`User ${socket.user.id} joined consultation ${consultationId}`);
      }
    });

    socket.on('send_message', async (data) => {
      const { consultationId, message } = data;
      
      try {
        const consultation = await prisma.consultation.findUnique({
          where: { id: consultationId }
        });

        if (consultation && consultation.status !== 'COMPLETED' && 
           (consultation.patientId === socket.user.id || consultation.doctorId === socket.user.id)) {
          
          // Save to DB
          const newMessage = await prisma.message.create({
            data: {
              consultationId,
              senderId: socket.user.id,
              message
            },
            include: {
              sender: { select: { id: true, name: true, role: true } }
            }
          });

          // Broadcast to room
          io.to(consultationId).emit('receive_message', newMessage);
        }
      } catch (error) {
        console.error('Socket message error:', error);
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.id}`);
    });
  });
};
