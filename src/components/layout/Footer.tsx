import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import { JanSarthiLogo } from '../illustrations/CivicIllustrations';
import { useI18n } from '../../i18n/useI18n';

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-[#171B54] text-slate-200 mt-auto">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <JanSarthiLogo dark />
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">{t('footerBlurb')}</p>
            <div className="h-1 w-48 rounded-full tricolour-bar" aria-hidden="true" />
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">{t('footerDisclaimer')}</p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4">{t('explore')}</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/schemes" className="hover:text-white transition-colors">
                  {t('navSchemes')}
                </Link>
              </li>
              <li>
                <Link to="/central" className="hover:text-white transition-colors">
                  {t('centralSchemes')}
                </Link>
              </li>
              <li>
                <Link to="/states" className="hover:text-white transition-colors">
                  {t('stateSchemes')}
                </Link>
              </li>
              <li>
                <Link to="/categories/agriculture" className="hover:text-white transition-colors">
                  {t('categories')}
                </Link>
              </li>
              <li>
                <Link to="/recommendations" className="hover:text-white transition-colors">
                  {t('recommendations')}
                </Link>
              </li>
            </ul>
          </div>

          {/* States */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4">{t('states')}</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/states/uttar-pradesh" className="hover:text-white transition-colors">
                  Uttar Pradesh
                </Link>
              </li>
              <li>
                <Link to="/states/maharashtra" className="hover:text-white transition-colors">
                  Maharashtra
                </Link>
              </li>
              <li>
                <Link to="/states/bihar" className="hover:text-white transition-colors">
                  Bihar
                </Link>
              </li>
              <li>
                <Link to="/states/madhya-pradesh" className="hover:text-white transition-colors">
                  Madhya Pradesh
                </Link>
              </li>
              <li>
                <Link
                  to="/states"
                  className="inline-flex items-center gap-1.5 font-semibold text-[#F28C28] hover:text-[#ffa54c] transition-colors"
                >
                  {t('allStates')}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* About & Legal */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4">{t('aboutLegal')}</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  {t('aboutHow')}
                </Link>
              </li>
              <li>
                <Link to="/about#data-sources" className="hover:text-white transition-colors">
                  {t('dataSources')}
                </Link>
              </li>
              <li>
                <Link to="/about#privacy" className="hover:text-white transition-colors">
                  {t('privacy')}
                </Link>
              </li>
              <li>
                <Link to="/about#terms" className="hover:text-white transition-colors">
                  {t('terms')}
                </Link>
              </li>
              <li>
                <Link to="/about#disclaimer" className="hover:text-white transition-colors">
                  {t('disclaimerAccess')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>{t('copyright')}</p>
          <p className="inline-flex items-center gap-1.5 text-slate-300">
            <Heart className="w-3.5 h-3.5 text-[#F28C28] fill-[#F28C28]" aria-hidden="true" />
            {t('madeInIndia')}
          </p>
        </div>
      </div>
    </footer>
  );
}
