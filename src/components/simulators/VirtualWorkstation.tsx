import React from 'react';
import {
  Bot,
  Briefcase,
  Calculator,
  FileSpreadsheet,
  FileText,
  Monitor,
  Palette,
  Presentation,
  Terminal,
  TrendingUp,
} from 'lucide-react';
import { SIMULATOR_LABELS, type SimulatorToolId } from '../../data/masterTrainingCatalog';
import {
  DesktopOsSimulator,
  ExcelStudioSimulator,
  PowerPointStudioSimulator,
  WordStudioSimulator,
} from './OfficeSimulators';
import {
  AiLabSimulator,
  CreativeMarketingSimulator,
  InterviewLeadershipSimulator,
  MarketsCryptoSimulator,
  SageErpSimulator,
  TerminalCodeSimulator,
} from './TechAndBusinessSimulators';
import { SimulatorAutoGrader } from './SimulatorAutoGrader';

const TOOL_ICONS: Record<SimulatorToolId, React.ComponentType<{ className?: string }>> = {
  desktop: Monitor,
  word: FileText,
  excel: FileSpreadsheet,
  powerpoint: Presentation,
  sage_erp: Calculator,
  terminal_code: Terminal,
  ai_lab: Bot,
  creative_marketing: Palette,
  markets_crypto: TrendingUp,
  interview_leadership: Briefcase,
};

const TOOL_ORDER: SimulatorToolId[] = [
  'desktop',
  'word',
  'excel',
  'powerpoint',
  'sage_erp',
  'terminal_code',
  'ai_lab',
  'creative_marketing',
  'markets_crypto',
  'interview_leadership',
];

interface VirtualWorkstationProps {
  activeTool: SimulatorToolId;
  onChangeTool: (tool: SimulatorToolId) => void;
}

export const VirtualWorkstation: React.FC<VirtualWorkstationProps> = ({
  activeTool,
  onChangeTool,
}) => {
  const meta = SIMULATOR_LABELS[activeTool];

  return (
    <section className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] overflow-hidden shadow-xs">
      {/* OS Dock / Launcher Bar */}
      <div className="px-3 py-2.5 bg-slate-50 dark:bg-[#0B111B] border-b border-[#D9E1EC] dark:border-[#243146] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {TOOL_ORDER.map((toolId) => {
          const Icon = TOOL_ICONS[toolId];
          const active = activeTool === toolId;
          return (
            <button
              key={toolId}
              type="button"
              onClick={() => onChangeTool(toolId)}
              className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#182235]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{SIMULATOR_LABELS[toolId].shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Active Window Header */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[#D9E1EC] dark:border-[#243146] flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
          {meta.label}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">{meta.description}</p>
      </div>

      {/* Active Simulator Workspace */}
      <div className="p-4 sm:p-6">
        {activeTool === 'desktop' && <DesktopOsSimulator onLaunchTool={onChangeTool} />}
        {activeTool === 'word' && <WordStudioSimulator />}
        {activeTool === 'excel' && <ExcelStudioSimulator />}
        {activeTool === 'powerpoint' && <PowerPointStudioSimulator />}
        {activeTool === 'sage_erp' && <SageErpSimulator />}
        {activeTool === 'terminal_code' && <TerminalCodeSimulator />}
        {activeTool === 'ai_lab' && <AiLabSimulator />}
        {activeTool === 'creative_marketing' && <CreativeMarketingSimulator />}
        {activeTool === 'markets_crypto' && <MarketsCryptoSimulator />}
        {activeTool === 'interview_leadership' && <InterviewLeadershipSimulator />}
        <SimulatorAutoGrader activeTool={activeTool} />
      </div>
    </section>
  );
};
