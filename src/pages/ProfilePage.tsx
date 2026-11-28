import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Car,
  Edit3,
  FileCheck2,
  Gift,
  Home,
  Landmark,
  LogOut,
  MapPin,
  Sparkles,
  Trash2,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateTotalAnnualHouseholdIncome,
  formatINR,
  getHouseholdHead,
  syncOccupationsWithMembers,
} from '../utils/householdCalculations';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { ConfirmationDialog } from '../components/ui/StateComponents';

export function ProfilePage() {
  const { user, authLoading, householdProfile, logout, deleteAccountAndProfile } = useApp();
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (authLoading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 text-center text-sm text-[#68718A]">
        Loading your profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-lg mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-2xl font-extrabold text-[#22256F]">Sign in to view your profile</h1>
          <p className="text-sm text-[#68718A]">
            Manage your account, update household information, and review personalised scheme
            suggestions.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/login"
              state={{ from: '/profile' }}
              className="px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-bold"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-xl border border-[#E5E7EF] text-[#22256F] text-sm font-bold"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const headInfo = householdProfile ? getHouseholdHead(householdProfile) : null;
  const totalAnnualIncome = householdProfile
    ? calculateTotalAnnualHouseholdIncome(
        syncOccupationsWithMembers(householdProfile.members, householdProfile.occupations)
      )
    : 0;

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    try {
      await deleteAccountAndProfile();
      setDeleteDialogOpen(false);
      navigate('/', { replace: true });
    } finally {
      setDeleting(false);
    }
  }

  const editSections = [
    {
      step: 1,
      title: 'Family Details',
      icon: Users,
      summary: householdProfile
        ? `${householdProfile.members.length} members · Head: ${
            headInfo?.member?.nameOrRelationship || 'Not set'
          }`
        : 'Not yet completed',
    },
    {
      step: 2,
      title: 'Occupation & Income',
      icon: Briefcase,
      summary: householdProfile
        ? `Total annual household income: ${formatINR(totalAnnualIncome)}`
        : 'Not yet completed',
    },
    {
      step: 3,
      title: 'Household Conditions',
      icon: Home,
      summary: householdProfile?.conditions.houseType
        ? `${householdProfile.conditions.houseType} (${householdProfile.conditions.houseOwnership || 'Ownership not set'})`
        : 'Not yet completed',
    },
    {
      step: 4,
      title: 'Location Details',
      icon: MapPin,
      summary: householdProfile?.locations.permanent.stateName
        ? `${householdProfile.locations.permanent.district}, ${householdProfile.locations.permanent.stateName}`
        : 'Not yet completed',
    },
    {
      step: 5,
      title: 'Government Document Availability',
      icon: FileCheck2,
      summary: householdProfile?.documents.aadhaarCard
        ? `Aadhaar: ${householdProfile.documents.aadhaarCard} · Ration Card: ${
            householdProfile.documents.rationCard || '—'
          }`
        : 'Not yet completed',
    },
    {
      step: 6,
      title: 'Existing Government Benefits',
      icon: Gift,
      summary: householdProfile
        ? householdProfile.existingBenefits.noneOfTheAbove
          ? 'None of the Above'
          : `${householdProfile.existingBenefits.schemes.length} scheme record(s)`
        : 'Not yet completed',
    },
    {
      step: 7,
      title: 'Loans & Financial Status',
      icon: Landmark,
      summary: householdProfile?.loansAndFinance.bankAccount.hasBankAccountForBenefits
        ? `Active loan: ${householdProfile.loansAndFinance.hasActiveLoan || '—'} · Bank account: ${
            householdProfile.loansAndFinance.bankAccount.hasBankAccountForBenefits
          }`
        : 'Not yet completed',
    },
    {
      step: 8,
      title: 'Assets & Vehicles',
      icon: Car,
      summary: householdProfile
        ? householdProfile.assets.noneOfTheAbove
          ? 'None of the Above'
          : `${householdProfile.assets.selectedAssets.length} asset category selected`
        : 'Not yet completed',
    },
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs items={[{ label: 'My Profile' }]} />

      {/* Personal Info Card */}
      <section className="bg-white border border-[#E5E7EF] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#22256F] text-white text-xl font-extrabold flex items-center justify-center shrink-0">
            {user.fullName
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#22256F]">{user.fullName}</h1>
            <p className="text-sm text-[#68718A]">{user.email}</p>
            <p className="text-xs font-bold text-[#16834B] mt-1">
              {householdProfile?.submittedAt
                ? 'Household profile completed'
                : 'Household profile pending completion'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/recommendations"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54] whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#F28C28]" aria-hidden="true" />
            Recommended Schemes
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E5E7EF] bg-white text-sm font-bold text-[#252A42] hover:bg-slate-50 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </section>

      {/* Household Sections Grid for Direct Viewing & Editing */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-[#22256F]">Household Information</h2>
            <p className="text-sm text-[#68718A]">
              Review or update any of the eight sections of your household profile anytime.
            </p>
          </div>
          <Link
            to="/profile/setup"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#22256F] hover:text-[#F28C28]"
          >
            {householdProfile?.submittedAt ? 'Open full 9-step form' : 'Complete household setup'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {editSections.map((sec) => {
            const Icon = sec.icon;
            return (
              <div
                key={sec.step}
                className="bg-white border border-[#E5E7EF] rounded-2xl p-5 flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#EEF0FA] text-[#22256F] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-[#22256F]">
                      {sec.step}. {sec.title}
                    </h3>
                    <p className="text-xs text-[#68718A] mt-1 leading-relaxed">{sec.summary}</p>
                  </div>
                </div>
                <Link
                  to={`/profile/setup?step=${sec.step}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EF] text-xs font-bold text-[#22256F] hover:bg-[#FFFCF7] shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Family Members Quick View */}
      {householdProfile && householdProfile.members.length > 0 && (
        <section className="bg-white border border-[#E5E7EF] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#22256F] flex items-center gap-2">
              <UserIcon className="w-4 h-4" aria-hidden="true" />
              Household Members ({householdProfile.members.length})
            </h2>
            <Link
              to="/profile/setup?step=1"
              className="text-xs font-bold text-[#22256F] hover:text-[#F28C28]"
            >
              Manage members
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {householdProfile.members.map((m, idx) => (
              <div
                key={m.id}
                className="p-4 rounded-xl bg-[#FFFCF7] border border-[#E5E7EF] text-xs space-y-1"
              >
                <p className="text-sm font-extrabold text-[#22256F]">
                  {m.nameOrRelationship || `Member ${idx + 1}`}
                  {m.id === householdProfile.householdHeadMemberId && (
                    <span className="ml-2 text-[11px] font-bold text-[#16834B]">· Head</span>
                  )}
                </p>
                <p className="text-[#68718A]">
                  Age {m.age !== '' ? m.age : '—'} · {m.gender} · {m.maritalStatus}
                </p>
                {m.casteCategory && <p className="text-[#68718A]">Category: {m.casteCategory}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Privacy & Account Deletion Control */}
      <section className="bg-white border border-red-200/80 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-red-800">
            Delete Profile & Household Information
          </h2>
          <p className="text-xs text-[#68718A] mt-1 max-w-2xl leading-relaxed">
            You are in full control of your personal and household information. Requesting deletion
            permanently removes your saved household details and account session from JanSarthi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDeleteDialogOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-300 bg-red-50 text-sm font-bold text-red-700 hover:bg-red-100 whitespace-nowrap shrink-0"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
          Request Profile Deletion
        </button>
      </section>

      <ConfirmationDialog
        open={deleteDialogOpen}
        title="Delete your profile and household data?"
        description="This action will permanently remove your account and all saved household questionnaire records. You can create a new account anytime in the future."
        confirmLabel="Yes, Delete My Data"
        cancelLabel="Keep My Profile"
        destructive
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
