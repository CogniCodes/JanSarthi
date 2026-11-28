import type {
  AddressPlace,
  FamilyMember,
  HouseholdProfile,
  IncomeRecord,
  OccupationRecord,
} from '../types';

export function createEmptyPlace(): AddressPlace {
  return {
    locality: '',
    stateSlug: '',
    stateName: '',
    district: '',
    classification: '',
  };
}

export function createDefaultMember(index: number, isSelf = false): FamilyMember {
  return {
    id: `member-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    nameOrRelationship: isSelf ? 'Self (Applicant)' : '',
    age: '',
    gender: 'Male',
    maritalStatus: isSelf ? 'Married' : 'Unmarried',
    casteCategory: '',
    isStudent: '',
    pregnancyStatus: '',
    hasDisability: 'No',
    disabilityPercentage: '',
  };
}

export function createDefaultOccupation(memberId: string): OccupationRecord {
  return {
    memberId,
    occupation: '',
    employmentStatus: '',
    income: {
      amount: '',
      period: 'monthly',
      source: '',
      notApplicableOrUnknown: false,
    },
  };
}

export function createInitialHouseholdProfile(userId?: string): HouseholdProfile {
  const selfMember: FamilyMember = {
    id: 'member-1',
    nameOrRelationship: 'Self (Applicant)',
    age: '',
    gender: 'Male',
    maritalStatus: 'Unmarried',
    casteCategory: '',
    isStudent: '',
    pregnancyStatus: '',
    hasDisability: 'No',
    disabilityPercentage: '',
  };

  return {
    userId,
    householdHeadMemberId: selfMember.id,
    members: [selfMember],
    occupations: [createDefaultOccupation(selfMember.id)],
    conditions: {
      basicNeedsStatus: '',
      houseType: '',
      houseOwnership: '',
      numberOfRooms: '',
      hasElectricity: '',
      hasWater: '',
      hasRationCard: '',
      rationCardCategory: '',
    },
    locations: {
      permanent: createEmptyPlace(),
      currentSameAsPermanent: true,
      current: createEmptyPlace(),
      workplaceApplicable: false,
      workplaceSameAsCurrent: true,
      workplace: createEmptyPlace(),
      additionalWorkplaces: [],
    },
    documents: {
      aadhaarCard: '',
      casteCertificate: '',
      incomeCertificate: '',
      domicileCertificate: '',
      rationCard: '',
      disabilityCertificate: '',
      landOwnershipDocuments: '',
    },
    existingBenefits: {
      noneOfTheAbove: false,
      schemes: [],
      hasPreviousAssistance: '',
      previousAssistanceNotes: '',
    },
    loansAndFinance: {
      hasActiveLoan: '',
      loans: [],
      bankAccount: {
        hasBankAccountForBenefits: '',
      },
    },
    assets: {
      noneOfTheAbove: false,
      selectedAssets: [],
      vehicles: [],
      ownsAgriculturalLand: '',
      landAreaAcres: '',
      landOwnershipDetails: '',
      otherAssetsDescription: '',
    },
    consentAccepted: false,
  };
}

/**
 * Determine whether pregnancy status should be offered for a family member.
 * Only shown for female members in reproductive age range (14-55) or unspecified age >= 14.
 */
export function isPregnancyStatusRelevant(member: FamilyMember): boolean {
  if (member.gender !== 'Female') return false;
  if (member.age === '') return true;
  return member.age >= 14 && member.age <= 55;
}

/**
 * Determine whether any member in the household has a reported disability.
 */
export function hasAnyDisabledMember(members: FamilyMember[]): boolean {
  return members.some((m) => m.hasDisability === 'Yes');
}

/**
 * Calculate annualized income for a single IncomeRecord.
 */
export function annualizeIncome(income: IncomeRecord): number {
  if (income.notApplicableOrUnknown) return 0;
  const raw = typeof income.amount === 'number' ? income.amount : Number(income.amount);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return income.period === 'monthly' ? Math.round(raw * 12) : Math.round(raw);
}

/**
 * Total Annual Household Income = Sum of Annualized Income of All Family Members.
 */
export function calculateTotalAnnualHouseholdIncome(occupations: OccupationRecord[]): number {
  return occupations.reduce((sum, record) => sum + annualizeIncome(record.income), 0);
}

/**
 * Format an integer amount using Indian numbering system (INR).
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Derive household head member and their age without duplicating age input.
 */
export function getHouseholdHead(profile: HouseholdProfile): {
  member: FamilyMember | undefined;
  age: number | '';
} {
  const member =
    profile.members.find((m) => m.id === profile.householdHeadMemberId) ?? profile.members[0];
  return {
    member,
    age: member ? member.age : '',
  };
}

/**
 * Keep occupations array synchronized with the members array whenever members are added/removed.
 */
export function syncOccupationsWithMembers(
  members: FamilyMember[],
  existingOccupations: OccupationRecord[]
): OccupationRecord[] {
  const map = new Map(existingOccupations.map((o) => [o.memberId, o]));
  return members.map((member) => {
    const existing = map.get(member.id);
    if (existing) return existing;
    const defaultOcc = createDefaultOccupation(member.id);
    if (member.isStudent === 'Yes') {
      defaultOcc.occupation = 'Student';
      defaultOcc.employmentStatus = 'Student';
      defaultOcc.income.notApplicableOrUnknown = true;
    }
    return defaultOcc;
  });
}

export interface StepValidationResult {
  isValid: boolean;
  errors: string[];
}

export function validateHouseholdStep(step: number, profile: HouseholdProfile): StepValidationResult {
  const errors: string[] = [];

  if (step === 1) {
    if (profile.members.length < 1) {
      errors.push('Add at least one household member.');
    }
    profile.members.forEach((member, idx) => {
      const label = member.nameOrRelationship.trim() || `Member ${idx + 1}`;
      if (!member.nameOrRelationship.trim()) {
        errors.push(`Member ${idx + 1}: Name or relationship is required.`);
      }
      if (member.age === '' || Number.isNaN(Number(member.age)) || Number(member.age) < 0 || Number(member.age) > 120) {
        errors.push(`${label}: Enter a valid age between 0 and 120.`);
      }
      if (member.hasDisability === 'Yes' && member.disabilityPercentage !== '' && member.disabilityPercentage !== undefined) {
        const pct = Number(member.disabilityPercentage);
        if (Number.isNaN(pct) || pct < 1 || pct > 100) {
          errors.push(`${label}: Disability percentage must be between 1 and 100.`);
        }
      }
    });
    if (!profile.householdHeadMemberId || !profile.members.some((m) => m.id === profile.householdHeadMemberId)) {
      errors.push('Select the household head from the listed family members.');
    }
  }

  if (step === 2) {
    const synced = syncOccupationsWithMembers(profile.members, profile.occupations);
    synced.forEach((occ, idx) => {
      const member = profile.members[idx];
      const label = member?.nameOrRelationship || `Member ${idx + 1}`;
      if (!occ.occupation) {
        errors.push(`${label}: Select an occupation.`);
      }
      if (!occ.employmentStatus) {
        errors.push(`${label}: Select an employment status.`);
      }
      if (!occ.income.notApplicableOrUnknown && occ.income.amount !== '' && Number(occ.income.amount) < 0) {
        errors.push(`${label}: Income cannot be negative.`);
      }
    });
  }

  if (step === 3) {
    const c = profile.conditions;
    if (!c.basicNeedsStatus) errors.push('Select how well your family can meet its basic needs.');
    if (!c.houseType) errors.push('Select the type of house.');
    if (!c.houseOwnership) errors.push('Select house ownership status.');
    if (c.numberOfRooms === '' || Number(c.numberOfRooms) < 0 || Number(c.numberOfRooms) > 50) {
      errors.push('Enter a valid number of rooms.');
    }
    if (!c.hasElectricity) errors.push('Select electricity availability.');
    if (!c.hasWater) errors.push('Select water availability.');
    if (!c.hasRationCard) errors.push('Indicate whether your household has a ration card.');
  }

  if (step === 4) {
    const perm = profile.locations.permanent;
    if (!perm.stateSlug) errors.push('Permanent residence: Select a State or Union Territory.');
    if (!perm.district) errors.push('Permanent residence: Select or enter a district.');
    if (!perm.locality.trim()) errors.push('Permanent residence: Enter village, town, or city.');
    if (!perm.classification) errors.push('Permanent residence: Select Rural or Urban.');

    if (!profile.locations.currentSameAsPermanent) {
      const curr = profile.locations.current;
      if (!curr.stateSlug) errors.push('Current residence: Select a State or Union Territory.');
      if (!curr.district) errors.push('Current residence: Select or enter a district.');
      if (!curr.locality.trim()) errors.push('Current residence: Enter village, town, or city.');
      if (!curr.classification) errors.push('Current residence: Select Rural or Urban.');
    }

    if (profile.locations.workplaceApplicable && !profile.locations.workplaceSameAsCurrent) {
      const work = profile.locations.workplace;
      if (!work.stateSlug) errors.push('Workplace location: Select a State or Union Territory.');
      if (!work.district) errors.push('Workplace location: Select or enter a district.');
    }
  }

  if (step === 5) {
    const d = profile.documents;
    if (!d.aadhaarCard) errors.push('Select Yes or No for Aadhaar Card availability.');
    if (!d.casteCertificate) errors.push('Select Yes or No for Caste Certificate availability.');
    if (!d.incomeCertificate) errors.push('Select Yes or No for Income Certificate availability.');
    if (!d.domicileCertificate) errors.push('Select Yes or No for Domicile Certificate availability.');
    if (!d.rationCard) errors.push('Select Yes or No for Ration Card availability.');
    if (hasAnyDisabledMember(profile.members) && !d.disabilityCertificate) {
      errors.push('Select Yes or No for Disability Certificate availability.');
    }
    if (!d.landOwnershipDocuments) errors.push('Select Yes or No for Land Ownership Documents availability.');
  }

  if (step === 6) {
    if (!profile.existingBenefits.noneOfTheAbove && profile.existingBenefits.schemes.length === 0) {
      errors.push('Select at least one scheme or choose "None of the Above".');
    }
    profile.existingBenefits.schemes.forEach((s) => {
      if (!s.memberId) {
        errors.push(`${s.schemeName}: Choose which family member applied or receives benefits.`);
      }
    });
  }

  if (step === 7) {
    if (!profile.loansAndFinance.hasActiveLoan) {
      errors.push('Indicate whether any family member has an active loan.');
    }
    if (profile.loansAndFinance.hasActiveLoan === 'Yes' && profile.loansAndFinance.loans.length === 0) {
      errors.push('Add at least one active loan record or select "No".');
    }
    if (!profile.loansAndFinance.bankAccount.hasBankAccountForBenefits) {
      errors.push('Indicate whether a bank account is available for receiving government benefits.');
    }
  }

  if (step === 8) {
    const a = profile.assets;
    if (!a.noneOfTheAbove && a.selectedAssets.length === 0) {
      errors.push('Select applicable household assets or choose "None of the Above".');
    }
    if (a.selectedAssets.includes('agriculturalLand') && a.landAreaAcres !== '' && Number(a.landAreaAcres) < 0) {
      errors.push('Agricultural land area cannot be negative.');
    }
  }

  if (step === 9) {
    if (!profile.consentAccepted) {
      errors.push('Please confirm your consent before submitting your household information.');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

export function calculateStepProgressPercent(step: number, totalSteps = 9): number {
  const clamped = Math.min(Math.max(step, 1), totalSteps);
  return Math.round((clamped / totalSteps) * 100);
}
