import React from 'react';
import type { PlanCode } from '../types';

interface PlanBadgeProps {
  plan: PlanCode;
  className?: string;
}

export const PlanBadge: React.FC<PlanBadgeProps> = ({ plan, className = '' }) => {
  if (plan === 'gratuito') return null;
  const master = plan === 'premium';
  return (
    <span className={`plan-badge ${master ? 'plan-badge--master' : 'plan-badge--pro'} ${className}`}>
      {master ? 'Destaque Master' : 'Destaque'}
    </span>
  );
};
