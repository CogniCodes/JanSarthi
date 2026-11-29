import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Coins,
  HeartPulse,
  Home,
  Route,
  Settings,
  ShieldCheck,
  Sprout,
  Users,
} from 'lucide-react';
import type { Category } from '../../types';
import { useI18n } from '../../i18n/useI18n';

function CategoryIcon({ iconKey, className }: { iconKey: Category['iconKey']; className: string }) {
  switch (iconKey) {
    case 'agriculture':
      return <Sprout className={className} />;
    case 'education':
      return <BookOpen className={className} />;
    case 'health':
      return <HeartPulse className={className} />;
    case 'employment':
      return <Briefcase className={className} />;
    case 'women-child':
      return <Users className={className} />;
    case 'housing':
      return <Home className={className} />;
    case 'social-security':
      return <ShieldCheck className={className} />;
    case 'finance':
      return <Coins className={className} />;
    case 'skill-development':
      return <Settings className={className} />;
    case 'infrastructure':
      return <Route className={className} />;
    default:
      return <BookOpen className={className} />;
  }
}

export function CategoryCard({ category }: { category: Category }) {
  const { t, categoryLabel } = useI18n();
  return (
    <Link
      to={`/categories/${category.slug}`}
      className={`group flex items-center justify-between gap-3 p-4 rounded-2xl border transition-all hover:shadow-sm ${category.tintClass}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-11 h-11 rounded-xl ${category.iconBgClass} flex items-center justify-center shrink-0 shadow-2xs`}
        >
          <CategoryIcon iconKey={category.iconKey} className={`w-5 h-5 ${category.iconColorClass}`} />
        </div>
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold text-[#252A42] truncate group-hover:text-[#22256F]">
            {categoryLabel(category.slug, category.name)}
          </h3>
          <p className="text-xs font-medium text-[#68718A] tabular-nums mt-0.5">
            {t('schemeCount', { n: category.schemeCount })}
          </p>
        </div>
      </div>
      <ArrowRight
        className="w-4 h-4 text-[#22256F]/60 group-hover:text-[#22256F] group-hover:translate-x-0.5 transition-transform shrink-0"
        aria-hidden="true"
      />
    </Link>
  );
}
