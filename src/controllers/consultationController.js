import prisma from '../config/db.js';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors.js';

export const createConsultation = async (req, res, next) => {
  try {
    const { doctorId } = req.body;

    if (!doctorId) {
      throw new BadRequestError('Doctor ID is required');
    }

    // Verify doctor exists
    const doctor = await prisma.user.findFirst({
      where: { id: doctorId, role: 'DOCTOR' }
    });

    if (!doctor) {
      throw new NotFoundError('Doctor not found');
    }

    const consultation = await prisma.consultation.create({
      data: {
        patientId: req.user.id,
        doctorId,
        status: 'PENDING'
      }
    });

    res.status(201).json({
      status: 'success',
      data: { consultation }
    });
  } catch (error) {
    next(error);
  }
};

export const getConsultations = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const where = req.user.role === 'PATIENT' 
      ? { patientId: req.user.id } 
      : { doctorId: req.user.id };

    const [consultations, total] = await Promise.all([
      prisma.consultation.findMany({
        where,
        skip,
        take: limit,
        include: {
          patient: { select: { id: true, name: true, email: true } },
          doctor: { select: { id: true, name: true, email: true } }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.consultation.count({ where })
    ]);

    res.status(200).json({
      status: 'success',
      results: consultations.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      data: { consultations }
    });
  } catch (error) {
    next(error);
  }
};

export const getConsultationById = async (req, res, next) => {
  try {
    const consultation = await prisma.consultation.findUnique({
      where: { id: req.params.id },
      include: {
        patient: { select: { id: true, name: true, email: true } },
        doctor: { select: { id: true, name: true, email: true } }
      }
    });

    if (!consultation) {
      throw new NotFoundError('Consultation not found');
    }

    // Verify access
    if (consultation.patientId !== req.user.id && consultation.doctorId !== req.user.id) {
      throw new ForbiddenError('You are not authorized to view this consultation');
    }

    res.status(200).json({
      status: 'success',
      data: { consultation }
    });
  } catch (error) {
    next(error);
  }
};

export const updateConsultationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['PENDING', 'ACTIVE', 'COMPLETED'];

    if (!validStatuses.includes(status)) {
      throw new BadRequestError('Invalid status');
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id: req.params.id }
    });

    if (!consultation) {
      throw new NotFoundError('Consultation not found');
    }

    // Only assigned doctor can change status
    if (consultation.doctorId !== req.user.id) {
      throw new ForbiddenError('Only the assigned doctor can change the status');
    }

    // Completed consultations cannot be modified
    if (consultation.status === 'COMPLETED') {
      throw new BadRequestError('Completed consultations cannot be modified');
    }

    const updatedConsultation = await prisma.consultation.update({
      where: { id: req.params.id },
      data: { status }
    });

    res.status(200).json({
      status: 'success',
      data: { consultation: updatedConsultation }
    });
  } catch (error) {
    next(error);
  }
};

// Chat Handlers
export const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    const consultationId = req.params.id;

    if (!message) {
      throw new BadRequestError('Message is required');
    }

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId }
    });

    if (!consultation) {
      throw new NotFoundError('Consultation not found');
    }

    // Verify access
    if (consultation.patientId !== req.user.id && consultation.doctorId !== req.user.id) {
      throw new ForbiddenError('You are not authorized to send messages in this consultation');
    }

    // Check if consultation is active
    if (consultation.status === 'COMPLETED') {
      throw new BadRequestError('Cannot send messages to a completed consultation');
    }

    const newMessage = await prisma.message.create({
      data: {
        consultationId,
        senderId: req.user.id,
        message
      }
    });

    res.status(201).json({
      status: 'success',
      data: { message: newMessage }
    });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const consultationId = req.params.id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const skip = (page - 1) * limit;

    const consultation = await prisma.consultation.findUnique({
      where: { id: consultationId }
    });

    if (!consultation) {
      throw new NotFoundError('Consultation not found');
    }

    // Verify access
    if (consultation.patientId !== req.user.id && consultation.doctorId !== req.user.id) {
      throw new ForbiddenError('You are not authorized to view messages in this consultation');
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { consultationId },
        skip,
        take: limit,
        orderBy: { timestamp: 'asc' }, // Chronological order
        include: {
          sender: { select: { id: true, name: true, role: true } }
        }
      }),
      prisma.message.count({ where: { consultationId } })
    ]);

    res.status(200).json({
      status: 'success',
      results: messages.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      data: { messages }
    });
  } catch (error) {
    next(error);
  }
};
