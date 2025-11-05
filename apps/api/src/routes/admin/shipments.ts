import { Router } from 'express';
import { prisma } from '../../lib/prisma';
import { authenticate, requireRole, AuthRequest } from '../../middleware/auth';
import { z } from 'zod';

export const adminShipmentRoutes = Router();

// Apply authentication and admin role requirement
adminShipmentRoutes.use(authenticate);
adminShipmentRoutes.use(requireRole('owner', 'admin', 'manager', 'fulfillment'));

const CreateShipmentSchema = z.object({
  orderId: z.string(),
  carrier: z.string().optional(),
  service: z.string().optional(),
  tracking: z.string().optional(),
  labelUrl: z.string().url().optional(),
});

const UpdateShipmentSchema = z.object({
  carrier: z.string().optional(),
  service: z.string().optional(),
  tracking: z.string().optional(),
  labelUrl: z.string().url().optional(),
  status: z.enum(['pending', 'in_transit', 'delivered', 'failed']).optional(),
});

// Create shipment
adminShipmentRoutes.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = CreateShipmentSchema.parse(req.body);

    // Verify order exists
    const order = await prisma.order.findUnique({
      where: { id: data.orderId },
    });

    if (!order) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Order not found',
      });
    }

    const shipment = await prisma.shipment.create({
      data: {
        orderId: data.orderId,
        carrier: data.carrier || null,
        service: data.service || null,
        tracking: data.tracking || null,
        labelUrl: data.labelUrl || null,
        status: 'pending',
      },
      include: {
        order: {
          select: {
            id: true,
            email: true,
            status: true,
          },
        },
      },
    });

    // Update order status to 'shipped' if not already
    if (order.status !== 'shipped' && order.status !== 'delivered') {
      await prisma.order.update({
        where: { id: data.orderId },
        data: { status: 'shipped' },
      });
    }

    res.status(201).json({
      ...shipment,
      createdAt: shipment.createdAt.toISOString(),
      updatedAt: shipment.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid shipment data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Update shipment
adminShipmentRoutes.patch('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const data = UpdateShipmentSchema.parse(req.body);

    const shipment = await prisma.shipment.findUnique({
      where: { id },
    });

    if (!shipment) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Shipment not found',
      });
    }

    const updatedShipment = await prisma.shipment.update({
      where: { id },
      data: {
        ...(data.carrier !== undefined && { carrier: data.carrier || null }),
        ...(data.service !== undefined && { service: data.service || null }),
        ...(data.tracking !== undefined && { tracking: data.tracking || null }),
        ...(data.labelUrl !== undefined && { labelUrl: data.labelUrl || null }),
        ...(data.status && { status: data.status }),
      },
      include: {
        order: {
          select: {
            id: true,
            email: true,
            status: true,
          },
        },
      },
    });

    // Update order status if shipment is delivered
    if (data.status === 'delivered') {
      await prisma.order.update({
        where: { id: shipment.orderId },
        data: { status: 'delivered' },
      });
    }

    res.json({
      ...updatedShipment,
      createdAt: updatedShipment.createdAt.toISOString(),
      updatedAt: updatedShipment.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid shipment data',
        errors: error.errors,
      });
    }
    next(error);
  }
});

// Get shipment by ID
adminShipmentRoutes.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const shipment = await prisma.shipment.findUnique({
      where: { id },
      include: {
        order: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
            items: {
              include: {
                variant: {
                  include: {
                    product: {
                      select: {
                        id: true,
                        title: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!shipment) {
      return res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Shipment not found',
      });
    }

    res.json({
      ...shipment,
      createdAt: shipment.createdAt.toISOString(),
      updatedAt: shipment.updatedAt.toISOString(),
    });
  } catch (error) {
    next(error);
  }
});


