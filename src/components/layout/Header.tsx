import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Globe,
  Info,
  LogOut,
  Menu,
  Phone,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { JanSarthiLogo } from '../illustrations/CivicIllustrations';

export function Header() {
  const { user, logout, languages, selectedLanguage, setSelectedLanguage, stats } = useApp();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentLang = languages.find((l) => l.code === selectedLanguage) ?? {
    code: 'en',
    label: 'EN',
    nativeLabel: 'English',
  };

  const initials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'JS';

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'All Schemes', to: '/schemes' },
    { label: 'Central', to: '/central' },
    { label: 'States', to: '/states' },
    { label: 'About', to: '/about' },
  ];

  async function handleLogout() {
    await logout();
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-[#E5E7EF]">
      {/* Top Civic Disclaimer Information Strip */}
      <div className="bg-[#171B54] text-white text-xs">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-slate-100">
            <Info className="w-3.5 h-3.5 text-[#F28C28] shrink-0" aria-hidden="true" />
            <span className="leading-snug">
              JanSarthi is an independent citizen information platform and is not an official website of the Government of India.
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-slate-200 shrink-0">
            {stats?.helplineNumber && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Phone className="w-3 h-3 text-slate-300" aria-hidden="true" />
                Helpline {stats.helplineNumber}
              </span>
            )}
            <span className="text-white/25" aria-hidden="true">|</span>
            <Link to="/about#accessibility" className="hover:text-white transition-colors whitespace-nowrap">
              Accessibility
            </Link>
            <span className="text-white/25" aria-hidden="true">|</span>
            <Link to="/about#sitemap" className="hover:text-white transition-colors whitespace-nowrap">
              Sitemap
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-[70px] flex items-center justify-between gap-4">
        {/* Left: Brand */}
        <Link to="/" className="flex items-center shrink-0" aria-label="JanSarthi Home">
          <JanSarthiLogo />
        </Link>

        {/* Center: Primary Navigation */}
        <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `px-4 py-2 rounded-lg text-[14px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#F28C28] text-white shadow-xs'
                    : 'text-[#252A42] hover:bg-[#22256F]/6 hover:text-[#22256F]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Language Selector + Login / Profile Dropdown */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {/* Language Dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-expanded={langMenuOpen}
              aria-haspopup="listbox"
              aria-label="Select display language"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E5E7EF] bg-white text-sm font-semibold text-[#252A42] hover:bg-slate-50 whitespace-nowrap"
            >
              <Globe className="w-4 h-4 text-[#22256F]" aria-hidden="true" />
              <span>{currentLang.label}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#68718A]" aria-hidden="true" />
            </button>

            {langMenuOpen && (
              <div
                role="listbox"
                aria-label="Supported languages"
                className="absolute right-0 mt-2 w-56 max-h-72 overflow-y-auto bg-white rounded-xl border border-[#E5E7EF] shadow-lg py-1.5 z-50"
              >
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#68718A] border-b border-[#E5E7EF]">
                  Language preference
                </div>
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    role="option"
                    aria-selected={lang.code === selectedLanguage}
                    onClick={() => {
                      setSelectedLanguage(lang.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between hover:bg-slate-50 ${
                      lang.code === selectedLanguage
                        ? 'font-bold text-[#22256F] bg-[#22256F]/5'
                        : 'text-[#252A42]'
                    }`}
                  >
                    <span>{lang.nativeLabel}</span>
                    <span className="text-xs text-[#68718A]">{lang.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Auth / Profile Control */}
          {user ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2.5 pl-2 pr-3.5 py-1.5 rounded-full border border-[#E5E7EF] bg-white hover:bg-slate-50"
              >
                <span className="w-8 h-8 rounded-full bg-[#22256F] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {initials}
                </span>
                <span className="text-sm font-semibold text-[#252A42] max-w-[130px] truncate">
                  {user.fullName}
                </span>
                <ChevronDown className="w-4 h-4 text-[#68718A]" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-[#E5E7EF] shadow-lg py-1.5 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[#E5E7EF]">
                    <p className="text-sm font-bold text-[#252A42] truncate">{user.fullName}</p>
                    <p className="text-xs text-[#68718A] truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#252A42] hover:bg-slate-50"
                  >
                    <UserIcon className="w-4 h-4 text-[#22256F]" />
                    My Profile
                  </Link>
                  <Link
                    to="/profile/setup"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#252A42] hover:bg-slate-50"
                  >
                    <Users className="w-4 h-4 text-[#16834B]" />
                    Household Information
                  </Link>
                  <Link
                    to="/recommendations"
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-[#252A42] hover:bg-slate-50"
                  >
                    <Sparkles className="w-4 h-4 text-[#F28C28]" />
                    Recommended Schemes
                  </Link>
                  <div className="border-t border-[#E5E7EF] mt-1 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-semibold hover:bg-[#171B54] whitespace-nowrap shrink-0"
            >
              <UserIcon className="w-4 h-4" aria-hidden="true" />
              Login
            </Link>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="lg:hidden p-2.5 rounded-xl border border-[#E5E7EF] text-[#22256F] hover:bg-slate-50"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-[#E5E7EF] px-4 py-4 space-y-4 shadow-md">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `px-4 py-3 rounded-xl text-sm font-semibold ${
                    isActive ? 'bg-[#F28C28] text-white' : 'text-[#252A42] hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="pt-3 border-t border-[#E5E7EF] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="mobile-lang-select" className="text-xs font-semibold text-[#68718A]">
                Language
              </label>
              <select
                id="mobile-lang-select"
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                className="px-3 py-2 text-sm font-medium border border-[#E5E7EF] rounded-xl bg-white text-[#252A42]"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="space-y-1.5 pt-2">
                <div className="px-3 py-2 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF]">
                  <p className="text-sm font-bold text-[#252A42]">{user.fullName}</p>
                  <p className="text-xs text-[#68718A]">{user.email}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#252A42] hover:bg-slate-50"
                >
                  My Profile
                </Link>
                <Link
                  to="/profile/setup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#252A42] hover:bg-slate-50"
                >
                  Household Information
                </Link>
                <Link
                  to="/recommendations"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-4 py-2.5 rounded-xl text-sm font-semibold text-[#252A42] hover:bg-slate-50"
                >
                  Recommended Schemes
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold text-red-700 hover:bg-red-50"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-3 rounded-xl bg-[#22256F] text-white text-sm font-semibold"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-center px-4 py-3 rounded-xl border border-[#22256F] text-[#22256F] text-sm font-semibold"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
