import React from 'react';
import { FeatureCard } from './FeatureCard';
import {
  checkServiceAccess,
  FeatureCategoryGroup,
  ServiceActionId,
} from '../config/navigationConfig';
import { AcademicStage } from '../data/curriculumData';
import { VirtualLifeState } from '../types/virtualLife';

interface FeatureCategoryProps {
  category: FeatureCategoryGroup;
  life: VirtualLifeState;
  currentStage: AcademicStage;
  onSelectAction: (action: ServiceActionId) => void;
  founderUnlimited?: boolean;
}

export const FeatureCategory: React.FC<FeatureCategoryProps> = ({
  category,
  life,
  currentStage,
  onSelectAction,
  founderUnlimited = false,
}) => {
  if (category.items.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="space-y-0.5 pb-1 border-b border-[#D9E1EC] dark:border-[#243146]">
        <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
          {category.title}
        </h2>
        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{category.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {category.items.map((item) => {
          const access = checkServiceAccess(item.action, life, currentStage, {
            minAge: item.minAge,
            adminOnly: item.adminOnly,
            founderUnlimited,
          });
          return (
            <FeatureCard
              key={item.id}
              title={item.title}
              subtitle={item.subtitle}
              iconName={item.iconName}
              tone={item.tone}
              locked={!access.allowed}
              lockLabel={!access.allowed ? access.requiredStageTitle : undefined}
              onClick={() => onSelectAction(item.action)}
            />
          );
        })}
      </div>
    </section>
  );
};
