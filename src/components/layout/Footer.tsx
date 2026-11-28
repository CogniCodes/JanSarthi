import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import { JanSarthiLogo } from '../illustrations/CivicIllustrations';

export function Footer() {
  return (
    <footer className="bg-[#171B54] text-slate-200 mt-auto">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-10 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <JanSarthiLogo dark />
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              A citizen-focused, independent information platform designed to make Central and State
              government welfare schemes discoverable, clear, and accessible for every Indian household.
            </p>
            <div className="h-1 w-48 rounded-full tricolour-bar" aria-hidden="true" />
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Disclaimer: JanSarthi is not an official Government of India website and is not affiliated
              with any government ministry or department. Always verify final eligibility on official portals.
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/schemes" className="hover:text-white transition-colors">
                  All Schemes
                </Link>
              </li>
              <li>
                <Link to="/central" className="hover:text-white transition-colors">
                  Central Schemes
                </Link>
              </li>
              <li>
                <Link to="/states" className="hover:text-white transition-colors">
                  State Schemes
                </Link>
              </li>
              <li>
                <Link to="/categories/agriculture" className="hover:text-white transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link to="/recommendations" className="hover:text-white transition-colors">
                  Recommendations
                </Link>
              </li>
            </ul>
          </div>

          {/* States */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4">States</h3>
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
                  All States / UTs
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          {/* About & Legal */}
          <div>
            <h3 className="text-sm font-bold text-white mb-4">About & Legal</h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About Us & How It Works
                </Link>
              </li>
              <li>
                <Link to="/about#data-sources" className="hover:text-white transition-colors">
                  Data Sources
                </Link>
              </li>
              <li>
                <Link to="/about#privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/about#terms" className="hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
              <li>
                <Link to="/about#disclaimer" className="hover:text-white transition-colors">
                  Disclaimer & Accessibility
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© 2026 JanSarthi.in · An independent civic information platform.</p>
          <p className="inline-flex items-center gap-1.5 text-slate-300">
            Made with <Heart className="w-3.5 h-3.5 text-[#F28C28] fill-[#F28C28]" aria-hidden="true" /> in India
          </p>
        </div>
      </div>
    </footer>
  );
}
