import prisma from '../config/db.js';
import { NotFoundError } from '../utils/errors.js';

export const getDoctors = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const [doctors, total] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'DOCTOR' },
        skip,
        take: limit,
        select: {
          id: true,
          name: true,
          email: true,
          doctorProfile: {
            select: {
              specialization: true,
              yearsOfExperience: true
            }
          }
        },
        orderBy: { name: 'asc' }
      }),
      prisma.user.count({ where: { role: 'DOCTOR' } })
    ]);

    res.status(200).json({
      status: 'success',
      results: doctors.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      },
      data: { doctors }
    });
  } catch (error) {
    next(error);
  }
};

export const getDoctorById = async (req, res, next) => {
  try {
    const doctor = await prisma.user.findFirst({
      where: { 
        id: req.params.id,
        role: 'DOCTOR'
      },
      select: {
        id: true,
        name: true,
        email: true,
        doctorProfile: {
          select: {
            specialization: true,
            yearsOfExperience: true
          }
        }
      }
    });

    if (!doctor) {
      throw new NotFoundError('Doctor not found');
    }

    res.status(200).json({
      status: 'success',
      data: { doctor }
    });
  } catch (error) {
    next(error);
  }
};
