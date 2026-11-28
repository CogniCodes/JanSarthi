import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Home, ShieldCheck, Sprout, Stethoscope } from 'lucide-react';
import type { SchemeUpdate } from '../../types';

function UpdateIcon({ type }: { type: SchemeUpdate['iconType'] }) {
  switch (type) {
    case 'shield':
      return <ShieldCheck className="w-5 h-5 text-[#16834B]" />;
    case 'heart':
      return <Heart className="w-5 h-5 text-[#F28C28]" />;
    case 'medical':
      return <Stethoscope className="w-5 h-5 text-[#22256F]" />;
    case 'sprout':
      return <Sprout className="w-5 h-5 text-[#16834B]" />;
    case 'home':
      return <Home className="w-5 h-5 text-[#6D28D9]" />;
  }
}

export function UpdateCard({ update }: { update: SchemeUpdate }) {
  return (
    <Link
      to={`/schemes/${update.schemeId}`}
      className="group flex items-center justify-between gap-3 p-4 rounded-xl bg-white border border-[#E5E7EF] hover:border-[#22256F]/30 hover:shadow-xs transition-all"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF] flex items-center justify-center shrink-0">
          <UpdateIcon type={update.iconType} />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#252A42] group-hover:text-[#22256F] leading-snug line-clamp-2">
            {update.schemeName}
            {update.stateName ? ` (${update.stateName})` : ''}
          </h3>
          <p className="text-xs text-[#68718A] mt-0.5 tabular-nums">Updated {update.updatedDate}</p>
        </div>
      </div>
      <ArrowRight
        className="w-4 h-4 text-[#22256F] shrink-0 group-hover:translate-x-0.5 transition-transform"
        aria-hidden="true"
      />
    </Link>
  );
}
