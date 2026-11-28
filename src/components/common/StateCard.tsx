import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { StateInfo } from '../../types';

export function StateCard({ state }: { state: StateInfo }) {
  return (
    <Link
      to={`/states/${state.slug}`}
      className="group bg-white border border-[#E5E7EF] rounded-2xl p-5 hover:border-[#22256F]/35 hover:shadow-md transition-all flex flex-col justify-between gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#68718A] mb-1">{state.type}</p>
          <h3 className="text-base font-extrabold text-[#22256F] group-hover:text-[#F28C28] transition-colors truncate">
            {state.name}
          </h3>
        </div>
        <span className="w-10 h-10 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF] text-sm font-extrabold text-[#22256F] flex items-center justify-center shrink-0">
          {state.abbreviation}
        </span>
      </div>

      <div className="text-xs text-[#68718A] leading-relaxed">
        <span className="font-semibold text-[#252A42]">Languages: </span>
        {state.languages.join(', ')}
      </div>

      <div className="pt-3 border-t border-[#E5E7EF]/70 flex items-center justify-between text-xs">
        <span className="font-bold text-[#16834B] tabular-nums">
          {state.schemeCount} schemes indexed
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-[#22256F] group-hover:translate-x-0.5 transition-transform">
          Explore
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
