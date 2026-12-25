import React, { useEffect, useState } from 'react';
import { Cpu, Mic, Volume2, Wifi } from 'lucide-react';

interface DeviceReport {
  online: boolean;
  effectiveType?: string;
  deviceMemoryGb?: number;
  storageUsageMb?: number;
  storageQuotaMb?: number;
  speechSynthesisSupported: boolean;
  mediaDevicesAvailable: boolean;
}

/**
 * Device Lifecycle Intelligence : diagnostic purement factuel des capacités réellement
 * exposées par le navigateur. Ne prétend jamais mesurer une caractéristique non fournie.
 */
export const DeviceLifecycleCard: React.FC = () => {
  const [report, setReport] = useState<DeviceReport | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { effectiveType?: string };
      };
      let storageUsageMb: number | undefined;
      let storageQuotaMb: number | undefined;
      try {
        if (nav.storage?.estimate) {
          const est = await nav.storage.estimate();
          if (typeof est.usage === 'number') storageUsageMb = Math.round((est.usage / 1048576) * 10) / 10;
          if (typeof est.quota === 'number') storageQuotaMb = Math.round(est.quota / 1048576);
        }
      } catch {
        // Ignorer si non exposé par le navigateur
      }
      if (!active) return;
      setReport({
        online: navigator.onLine,
        effectiveType: nav.connection?.effectiveType,
        deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : undefined,
        storageUsageMb,
        storageQuotaMb,
        speechSynthesisSupported: typeof window !== 'undefined' && 'speechSynthesis' in window,
        mediaDevicesAvailable: Boolean(nav.mediaDevices?.getUserMedia),
      });
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  if (!report) return null;

  return (
    <div className="p-3.5 rounded-xl border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#18191A] text-xs space-y-2">
      <div className="font-semibold text-[#050505] dark:text-[#E4E6EB] flex items-center gap-1.5">
        <Cpu className="w-3.5 h-3.5 text-[#1877F2] dark:text-[#4599FF]" />
        <span>Diagnostic appareil (capacités réellement exposées)</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
        <div className="flex items-center gap-1">
          <Wifi className="w-3 h-3" />
          <span>{report.online ? 'En ligne' : 'Hors ligne'}{report.effectiveType ? ` (${report.effectiveType})` : ''}</span>
        </div>
        <div className="flex items-center gap-1">
          <Volume2 className="w-3 h-3" />
          <span>Audio vocal : {report.speechSynthesisSupported ? 'Supporté' : 'Limité'}</span>
        </div>
        <div className="flex items-center gap-1">
          <Mic className="w-3 h-3" />
          <span>Micro/Caméra : {report.mediaDevicesAvailable ? 'Disponible' : 'Non exposé'}</span>
        </div>
        <div>
          Mémoire : {report.deviceMemoryGb !== undefined ? `${report.deviceMemoryGb} Go` : 'Non exposée'}
        </div>
      </div>
      {report.storageUsageMb !== undefined && report.storageQuotaMb !== undefined && (
        <div className="text-[10px] text-[#65676B] dark:text-[#B0B3B8]">
          Stockage navigateur utilisé : {report.storageUsageMb} Mo / {report.storageQuotaMb} Mo
        </div>
      )}
    </div>
  );
};
