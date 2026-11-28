import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Briefcase,
  Car,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  Gift,
  Home,
  Info,
  Landmark,
  Lock,
  MapPin,
  Users,
} from 'lucide-react';
import type { HouseholdProfile, Scheme, StateInfo } from '../types';
import { useApp } from '../context/AppContext';
import { janSarthiApi } from '../services/apiClient';
import {
  createInitialHouseholdProfile,
  validateHouseholdStep,
} from '../utils/householdCalculations';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import {
  ClipboardChecklistIllustration,
  IndiaGateBannerIllustration,
} from '../components/illustrations/CivicIllustrations';
import {
  HOUSEHOLD_STEPS,
  HouseholdProgressTracker,
} from '../components/household/HouseholdProgressTracker';
import { Step1FamilyDetails } from '../components/household/Step1FamilyDetails';
import { Step2OccupationIncome } from '../components/household/Step2OccupationIncome';
import { Step3HouseholdConditions } from '../components/household/Step3HouseholdConditions';
import { Step4LocationDetails } from '../components/household/Step4LocationDetails';
import { Step5DocumentAvailability } from '../components/household/Step5DocumentAvailability';
import { Step6ExistingBenefits } from '../components/household/Step6ExistingBenefits';
import { Step7LoansFinancial } from '../components/household/Step7LoansFinancial';
import { Step8AssetsVehicles } from '../components/household/Step8AssetsVehicles';
import { Step9ReviewSubmit } from '../components/household/Step9ReviewSubmit';
import { SuccessState } from '../components/ui/StateComponents';

const STEP_DESCRIPTIONS: Record<number, string> = {
  1: 'Tell us about the members of your household.',
  2: 'Share occupation, employment status, and income details for each family member.',
  3: 'Tell us about your housing, basic facilities, and ration card status.',
  4: 'Provide your permanent, current, and workplace locations.',
  5: 'Indicate YES or NO for which government documents your household currently has.',
  6: 'Let us know about government schemes you have applied for or received.',
  7: 'Share active loan details (if any) and bank account availability for benefits.',
  8: 'Select vehicles, agricultural land, and other significant household assets.',
  9: 'Carefully review your household information before submitting.',
};

function StepIcon({ step }: { step: number }) {
  const cls = 'w-6 h-6';
  switch (step) {
    case 1:
      return <Users className={cls} />;
    case 2:
      return <Briefcase className={cls} />;
    case 3:
      return <Home className={cls} />;
    case 4:
      return <MapPin className={cls} />;
    case 5:
      return <FileCheck2 className={cls} />;
    case 6:
      return <Gift className={cls} />;
    case 7:
      return <Landmark className={cls} />;
    case 8:
      return <Car className={cls} />;
    default:
      return <ClipboardCheck className={cls} />;
  }
}

export function HouseholdSetupPage() {
  const { user, authLoading, householdProfile, saveHouseholdDraft, submitHouseholdProfile } =
    useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialStepParam = Number(searchParams.get('step')) || 1;
  const clampedInitialStep = Math.min(Math.max(initialStepParam, 1), 9);

  const [currentStep, setCurrentStep] = useState<number>(clampedInitialStep);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [profile, setProfile] = useState<HouseholdProfile>(() =>
    householdProfile ?? createInitialHouseholdProfile(user?.id)
  );
  const [states, setStates] = useState<StateInfo[]>([]);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  // Sync loaded household profile when context initializes
  useEffect(() => {
    if (householdProfile) {
      setProfile(householdProfile);
      if (householdProfile.submittedAt) {
        setCompletedSteps([1, 2, 3, 4, 5, 6, 7, 8]);
      }
    } else if (user) {
      setProfile((prev) => ({ ...prev, userId: user.id }));
    }
  }, [householdProfile, user]);

  useEffect(() => {
    const requestedStep = Number(searchParams.get('step'));
    if (requestedStep >= 1 && requestedStep <= 9) {
      setCurrentStep(requestedStep);
    }
  }, [searchParams]);

  useEffect(() => {
    Promise.all([janSarthiApi.getStates(), janSarthiApi.getAllSchemesList()])
      .then(([st, sc]) => {
        setStates(st);
        setSchemes(sc);
      })
      .catch(() => {
        // graceful fallback
      });
  }, []);

  if (authLoading) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12 text-center text-sm text-[#68718A]">
        Loading your household profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-lg mx-auto bg-white border border-[#E5E7EF] rounded-3xl p-8 text-center space-y-4 shadow-2xs">
          <ClipboardChecklistIllustration className="w-20 h-20 mx-auto" />
          <h1 className="text-2xl font-extrabold text-[#22256F]">
            Sign in to share your household details
          </h1>
          <p className="text-sm text-[#68718A] leading-relaxed">
            Create an email account or log in so your household information is securely saved and
            used to suggest relevant Central and State government welfare schemes.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/register"
              className="px-5 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54]"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              state={{ from: '/profile/setup' }}
              className="px-5 py-2.5 rounded-xl border border-[#E5E7EF] text-[#22256F] text-sm font-bold hover:bg-slate-50"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentMeta = HOUSEHOLD_STEPS[currentStep - 1];
  const nextMeta = HOUSEHOLD_STEPS[currentStep];

  function goToStep(stepNumber: number) {
    setValidationErrors([]);
    setSaveNotice(null);
    setSubmitError(null);
    setCurrentStep(stepNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSaveAndContinueLater() {
    setSaving(true);
    setSaveNotice(null);
    setSubmitError(null);
    try {
      await saveHouseholdDraft(profile);
      setSaveNotice('Your progress has been saved. You can return and continue anytime from your profile.');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save draft right now.');
    } finally {
      setSaving(false);
    }
  }

  async function handleNextOrSubmit() {
    setSaveNotice(null);
    setSubmitError(null);
    const result = validateHouseholdStep(currentStep, profile);
    if (!result.isValid) {
      setValidationErrors(result.errors);
      window.scrollTo({ top: 180, behavior: 'smooth' });
      return;
    }

    setValidationErrors([]);

    if (currentStep < 9) {
      setCompletedSteps((prev) => (prev.includes(currentStep) ? prev : [...prev, currentStep]));
      // Persist draft quietly when advancing
      try {
        await saveHouseholdDraft(profile);
      } catch {
        // non-blocking draft save
      }
      goToStep(currentStep + 1);
      return;
    }

    // Final Step 9 Submission
    setSaving(true);
    try {
      await submitHouseholdProfile(profile);
      setCompletedSteps([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      setSubmittedSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Submission failed. Please review your details and try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (submittedSuccess) {
    return (
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-12">
        <SuccessState
          title="Your household information has been submitted successfully."
          description="Thank you for completing your 9-step household profile. We can now display Central and State welfare schemes that may be relevant to your family’s profile, occupation, and living conditions."
          primaryActionLabel="Explore Recommended Schemes"
          onPrimaryAction={() => navigate('/recommendations')}
          secondaryActionLabel="View My Profile"
          onSecondaryAction={() => navigate('/profile')}
        />
      </div>
    );
  }

  return (
    <div className="bg-[#FFFCF7] pb-12">
      {/* Top Banner matching JanSarthi Household Screenshot */}
      <div className="border-b border-[#E5E7EF]/70 bg-gradient-to-r from-[#FFFCF7] via-[#FFF9EE] to-[#F7FBF7]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-6 pb-5">
          <Breadcrumbs
            items={[
              { label: 'Profile', to: '/profile' },
              { label: 'Household Information' },
            ]}
          />

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-4">
              <ClipboardChecklistIllustration className="w-16 h-16 sm:w-20 sm:h-20 shrink-0" />
              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-[#22256F] tracking-tight">
                  Let’s understand your household
                </h1>
                <p className="text-sm sm:text-[15px] text-[#68718A] mt-1.5 max-w-2xl leading-relaxed">
                  Tell us a little about your family, living conditions and current situation so we
                  can suggest government schemes that may be relevant for you.
                </p>
              </div>
            </div>

            <div className="hidden lg:block w-72 shrink-0 -mb-5">
              <IndiaGateBannerIllustration />
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Wizard Body */}
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Vertical Progress Tracker */}
          <div className="lg:col-span-3">
            <HouseholdProgressTracker
              currentStep={currentStep}
              completedSteps={completedSteps}
              onStepSelect={goToStep}
            />
          </div>

          {/* Right Form Card */}
          <div className="lg:col-span-9 bg-white border border-[#E5E7EF] rounded-3xl p-5 sm:p-8 shadow-2xs">
            {/* Step Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E5E7EF]/80">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#EEF0FA] text-[#22256F] flex items-center justify-center shrink-0">
                  <StepIcon step={currentStep} />
                </div>
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-[#22256F]">
                    Step {currentStep} of 9: {currentMeta.title}
                  </h2>
                  <p className="text-sm text-[#68718A] mt-0.5">{STEP_DESCRIPTIONS[currentStep]}</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#68718A] self-start sm:self-center whitespace-nowrap">
                <span className="text-red-600 font-bold">*</span> Required fields
              </span>
            </div>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Please complete the required fields before continuing:</span>
                </div>
                <ul className="list-disc pl-6 text-xs text-red-700 space-y-1">
                  {validationErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Submit Error */}
            {submitError && (
              <div
                role="alert"
                className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Draft Save Confirmation */}
            {saveNotice && (
              <div
                role="status"
                className="mb-6 p-4 rounded-2xl bg-[#EEF7ED] border border-[#CBE8CB] flex items-start gap-2.5 text-sm text-[#16834B] font-medium"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{saveNotice}</span>
              </div>
            )}

            {/* Active Step Body */}
            <div>
              {currentStep === 1 && (
                <Step1FamilyDetails profile={profile} onChange={setProfile} />
              )}
              {currentStep === 2 && (
                <Step2OccupationIncome profile={profile} onChange={setProfile} />
              )}
              {currentStep === 3 && (
                <Step3HouseholdConditions profile={profile} states={states} onChange={setProfile} />
              )}
              {currentStep === 4 && (
                <Step4LocationDetails profile={profile} states={states} onChange={setProfile} />
              )}
              {currentStep === 5 && (
                <Step5DocumentAvailability profile={profile} onChange={setProfile} />
              )}
              {currentStep === 6 && (
                <Step6ExistingBenefits
                  profile={profile}
                  availableSchemes={schemes}
                  onChange={setProfile}
                />
              )}
              {currentStep === 7 && (
                <Step7LoansFinancial profile={profile} onChange={setProfile} />
              )}
              {currentStep === 8 && (
                <Step8AssetsVehicles profile={profile} onChange={setProfile} />
              )}
              {currentStep === 9 && (
                <Step9ReviewSubmit
                  profile={profile}
                  onEditStep={goToStep}
                  onConsentChange={(accepted) =>
                    setProfile((prev) => ({ ...prev, consentAccepted: accepted }))
                  }
                />
              )}
            </div>

            {/* Footer Action Controls */}
            <div className="mt-8 pt-6 border-t border-[#E5E7EF] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => (currentStep > 1 ? goToStep(currentStep - 1) : navigate('/'))}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#D4DAE8] bg-white text-sm font-bold text-[#22256F] hover:bg-slate-50 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAndContinueLater}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#22256F]/30 bg-white text-sm font-bold text-[#22256F] hover:bg-[#FFFCF7] whitespace-nowrap disabled:opacity-60"
                >
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  Save and Continue Later
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleNextOrSubmit}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54] whitespace-nowrap disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : currentStep < 9
                    ? `Continue to ${nextMeta?.title}`
                    : 'Submit Household Information'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Privacy Reassurance Bar matching JanSarthi Reference */}
        <div className="mt-8 bg-[#FFF9EE] border border-[#EFE3CE] rounded-2xl px-6 py-4 flex flex-col md:flex-row items-center justify-center gap-4 md:gap-8 text-xs font-semibold text-[#252A42]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#22256F] shrink-0" aria-hidden="true" />
            <span>Your information is safe and used only to suggest relevant government schemes.</span>
          </div>
          <span className="hidden md:inline text-slate-300" aria-hidden="true">|</span>
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-[#22256F] shrink-0" aria-hidden="true" />
            <span>You can edit this information anytime from your profile.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
