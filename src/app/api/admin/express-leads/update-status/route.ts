import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { leadId, status, stopReminders } = body;

    if (!leadId) {
      return NextResponse.json({ error: 'leadId es requerido' }, { status: 400 });
    }

    const lead = await prisma.expressLead.findUnique({
      where: { id: leadId },
    });

    if (!lead) {
      return NextResponse.json({ error: 'Lead no encontrado' }, { status: 404 });
    }

    // Determinar valores finales
    let newStatus = status || lead.status;
    let newStopReminders = typeof stopReminders === 'boolean' ? stopReminders : (newStatus === 'sin_recordatorios');

    // Si se pasa status "sin_recordatorios", forzar stopReminders = true
    if (newStatus === 'sin_recordatorios') {
      newStopReminders = true;
    } else if (stopReminders === false && newStatus === 'sin_recordatorios') {
      // Si explícitamente se reactiva, restaurar status natural
      newStatus = lead.cita ? 'cita_agendada' : (lead.brief ? 'brief_completado' : 'cupon_enviado');
    }

    const updated = await prisma.expressLead.update({
      where: { id: leadId },
      data: {
        status: newStatus,
        stopReminders: newStopReminders,
      },
    });

    return NextResponse.json({
      success: true,
      leadId: updated.id,
      status: updated.status,
      stopReminders: updated.stopReminders,
    });
  } catch (error) {
    console.error('Error actualizando estatus del lead:', error);
    return NextResponse.json(
      { error: 'Error interno al actualizar estatus' },
      { status: 500 }
    );
  }
}
