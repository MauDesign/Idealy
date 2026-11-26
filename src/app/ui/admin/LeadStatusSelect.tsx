'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  FileText,
  Clock,
  BellOff,
  Bell,
  Loader2,
  ChevronDown,
  Check,
} from 'lucide-react';

interface LeadStatusSelectProps {
  leadId: string;
  initialStatus: string;
  initialStopReminders: boolean;
  hasBrief?: boolean;
  hasCita?: boolean;
}

export default function LeadStatusSelect({
  leadId,
  initialStatus,
  initialStopReminders,
  hasBrief = false,
  hasCita = false,
}: LeadStatusSelectProps) {
  const router = useRouter();
  const [status, setStatus] = useState<string>(initialStatus);
  const [stopReminders, setStopReminders] = useState<boolean>(initialStopReminders || initialStatus === 'sin_recordatorios');
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  // Determinar si los recordatorios están desactivados
  const isSilenced = stopReminders || status === 'sin_recordatorios';

  const updateStatusOnServer = async (newStatus: string, newStopReminders: boolean) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/express-leads/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leadId,
          status: newStatus,
          stopReminders: newStopReminders,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStatus(data.status);
        setStopReminders(data.stopReminders);
        setIsOpen(false);
        router.refresh();
      } else {
        alert(data.error || 'Error al actualizar estatus');
      }
    } catch (err) {
      console.error('Error updating status:', err);
      alert('Error de conexión al actualizar estatus');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (newStatusVal: string) => {
    if (loading) return;
    const willStop = newStatusVal === 'sin_recordatorios';
    updateStatusOnServer(newStatusVal, willStop);
  };

  const handleQuickToggleSilenced = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading) return;

    if (isSilenced) {
      // Reactivar
      const naturalStatus = hasCita ? 'cita_agendada' : (hasBrief ? 'brief_completado' : 'cupon_enviado');
      updateStatusOnServer(naturalStatus, false);
    } else {
      // Silenciar / Sin recordatorios
      updateStatusOnServer('sin_recordatorios', true);
    }
  };

  // Render del badge según estatus
  const renderBadge = () => {
    if (loading) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-base-200 text-base-content/60">
          <Loader2 className="w-3 h-3 animate-spin" />
          Guardando...
        </span>
      );
    }

    if (isSilenced) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
          <BellOff className="w-3 h-3 text-rose-500" />
          Sin Recordatorios
        </span>
      );
    }

    if (hasCita || status === 'cita_agendada') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
          <Calendar className="w-3 h-3" />
          Cita Agendada
        </span>
      );
    }

    if (hasBrief || status === 'brief_completado') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#00b4a6]/15 text-[#00b4a6] border border-[#00b4a6]/30">
          <FileText className="w-3 h-3" />
          Brief Listo
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-base-200 text-base-content/60">
        <Clock className="w-3 h-3" />
        Cupón Enviado
      </span>
    );
  };

  return (
    <div className="relative inline-block text-left">
      <div className="flex items-center gap-1">
        {/* Badge principal con menú desplegable */}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          disabled={loading}
          title="Clic para cambiar estatus o silenciar recordatorios"
          className="inline-flex items-center gap-1 hover:opacity-85 transition-opacity cursor-pointer group"
        >
          {renderBadge()}
          <ChevronDown className="w-3 h-3 text-base-content/40 group-hover:text-base-content/70 transition-colors" />
        </button>

        {/* Botón rápido de 1-clic para silenciar / reactivar recordatorios */}
        <button
          type="button"
          onClick={handleQuickToggleSilenced}
          disabled={loading}
          title={
            isSilenced
              ? 'Recordatorios pausados. Clic para reactivar recordatorios de certificado.'
              : 'Clic para marcar "Sin Recordatorios" (no enviar más mensajes de certificado).'
          }
          className={`p-1 rounded-lg border transition-all cursor-pointer ${
            isSilenced
              ? 'bg-rose-500/10 text-rose-600 border-rose-300 dark:border-rose-900 hover:bg-rose-500/20'
              : 'bg-base-200/50 text-base-content/40 border-transparent hover:text-rose-500 hover:bg-rose-500/10 hover:border-rose-200'
          }`}
        >
          {isSilenced ? (
            <BellOff className="w-3.5 h-3.5 text-rose-500" />
          ) : (
            <Bell className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Menú Dropdown para cambiar estatus */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute left-0 mt-1 w-56 rounded-2xl bg-base-100 border border-base-300 shadow-xl z-50 p-1.5 text-xs animate-in fade-in zoom-in-95 duration-100">
            <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-base-content/50 border-b border-base-200">
              Estatus del Lead
            </div>

            {/* Opción 1: Sin Recordatorios */}
            <button
              type="button"
              onClick={() => handleSelect('sin_recordatorios')}
              className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between font-semibold transition-colors ${
                isSilenced
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 font-bold'
                  : 'hover:bg-rose-500/10 text-rose-600'
              }`}
            >
              <div className="flex items-center gap-2">
                <BellOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <div>
                  <div>🚫 Sin Recordatorios</div>
                  <div className="text-[10px] font-normal text-base-content/50">
                    No enviar más WhatsApps
                  </div>
                </div>
              </div>
              {isSilenced && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
            </button>

            {/* Opción 2: Cupón Enviado */}
            <button
              type="button"
              onClick={() => handleSelect('cupon_enviado')}
              className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between font-medium transition-colors ${
                !isSilenced && status === 'cupon_enviado'
                  ? 'bg-primary/10 text-primary font-bold'
                  : 'hover:bg-base-200 text-base-content'
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-base-content/60 shrink-0" />
                <div>
                  <div>📩 Cupón Enviado</div>
                  <div className="text-[10px] text-base-content/50">
                    Activo para recordatorios
                  </div>
                </div>
              </div>
              {!isSilenced && status === 'cupon_enviado' && (
                <Check className="w-3.5 h-3.5 text-primary shrink-0" />
              )}
            </button>

            {/* Opción 3: Brief Completado */}
            <button
              type="button"
              onClick={() => handleSelect('brief_completado')}
              className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between font-medium transition-colors ${
                !isSilenced && status === 'brief_completado'
                  ? 'bg-[#00b4a6]/15 text-[#00b4a6] font-bold'
                  : 'hover:bg-base-200 text-base-content'
              }`}
            >
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[#00b4a6] shrink-0" />
                <div>
                  <div>📝 Brief Listo</div>
                  <div className="text-[10px] text-base-content/50">
                    Respuestas recibidas
                  </div>
                </div>
              </div>
              {!isSilenced && status === 'brief_completado' && (
                <Check className="w-3.5 h-3.5 text-[#00b4a6] shrink-0" />
              )}
            </button>

            {/* Opción 4: Cita Agendada */}
            <button
              type="button"
              onClick={() => handleSelect('cita_agendada')}
              className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center justify-between font-medium transition-colors ${
                !isSilenced && status === 'cita_agendada'
                  ? 'bg-emerald-500/15 text-emerald-600 font-bold'
                  : 'hover:bg-base-200 text-base-content'
              }`}
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <div>
                  <div>📅 Cita Agendada</div>
                  <div className="text-[10px] text-base-content/50">
                    Videollamada apartada
                  </div>
                </div>
              </div>
              {!isSilenced && status === 'cita_agendada' && (
                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
