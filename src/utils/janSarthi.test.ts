import test from 'node:test';
import assert from 'node:assert/strict';
import {
  annualizeIncome,
  calculateStepProgressPercent,
  calculateTotalAnnualHouseholdIncome,
  createInitialHouseholdProfile,
  formatINR,
  getHouseholdHead,
  isPregnancyStatusRelevant,
  validateHouseholdStep,
} from './householdCalculations';
import { evaluatePasswordStrength, isValidEmail, validateRegistrationInput } from './authValidation';
import { filterAndSortSchemes } from './schemeFilters';
import { findSchemeByIdentity } from './schemeIdentity';
import type { Scheme } from '../types';

test('annualizes monthly and annual incomes and sums total household income', () => {
  const monthlyIncome = annualizeIncome({
    amount: 15000,
    period: 'monthly',
    source: 'Salary',
    notApplicableOrUnknown: false,
  });
  const annualIncome = annualizeIncome({
    amount: 120000,
    period: 'annual',
    source: 'Farming',
    notApplicableOrUnknown: false,
  });
  const unknownIncome = annualizeIncome({
    amount: 50000,
    period: 'monthly',
    source: 'Other',
    notApplicableOrUnknown: true,
  });

  assert.equal(monthlyIncome, 180000);
  assert.equal(annualIncome, 120000);
  assert.equal(unknownIncome, 0);

  const total = calculateTotalAnnualHouseholdIncome([
    {
      memberId: 'm1',
      occupation: 'Private employee',
      employmentStatus: 'Employed',
      income: { amount: 15000, period: 'monthly', source: 'Salary', notApplicableOrUnknown: false },
    },
    {
      memberId: 'm2',
      occupation: 'Farmer',
      employmentStatus: 'Self-employed',
      income: { amount: 120000, period: 'annual', source: 'Farming', notApplicableOrUnknown: false },
    },
  ]);

  assert.equal(total, 300000);
  assert.equal(formatINR(total), '₹3,00,000');
});

test('derives household head age from selected member without duplicating input', () => {
  const profile = createInitialHouseholdProfile('u1');
  profile.members[0].age = 34;
  profile.members.push({
    id: 'm2',
    nameOrRelationship: 'Mother',
    age: 62,
    gender: 'Female',
    maritalStatus: 'Widowed',
    casteCategory: 'OBC',
    isStudent: 'No',
    pregnancyStatus: '',
    hasDisability: 'Yes',
    disabilityPercentage: 45,
  });
  profile.householdHeadMemberId = 'm2';

  const head = getHouseholdHead(profile);
  assert.equal(head.member?.nameOrRelationship, 'Mother');
  assert.equal(head.age, 62);
});

test('evaluates pregnancy status relevance strictly for female members of reproductive age', () => {
  assert.equal(
    isPregnancyStatusRelevant({
      id: '1',
      nameOrRelationship: 'Spouse',
      age: 26,
      gender: 'Female',
      maritalStatus: 'Married',
      casteCategory: '',
      isStudent: 'No',
      pregnancyStatus: '',
      hasDisability: 'No',
    }),
    true
  );
  assert.equal(
    isPregnancyStatusRelevant({
      id: '2',
      nameOrRelationship: 'Self',
      age: 28,
      gender: 'Male',
      maritalStatus: 'Married',
      casteCategory: '',
      isStudent: 'No',
      pregnancyStatus: '',
      hasDisability: 'No',
    }),
    false
  );
  assert.equal(
    isPregnancyStatusRelevant({
      id: '3',
      nameOrRelationship: 'Daughter',
      age: 6,
      gender: 'Female',
      maritalStatus: 'Not Applicable',
      casteCategory: '',
      isStudent: 'Yes',
      pregnancyStatus: '',
      hasDisability: 'No',
    }),
    false
  );
});

test('validates household wizard steps including Step 5 Yes/No documents and Step 9 consent', () => {
  const profile = createInitialHouseholdProfile();
  assert.equal(validateHouseholdStep(1, profile).isValid, false);
  profile.members[0].age = 28;
  assert.equal(validateHouseholdStep(1, profile).isValid, true);

  assert.equal(validateHouseholdStep(5, profile).isValid, false);
  profile.documents = {
    aadhaarCard: 'Yes',
    casteCertificate: 'No',
    incomeCertificate: 'Yes',
    domicileCertificate: 'Yes',
    rationCard: 'Yes',
    disabilityCertificate: '',
    landOwnershipDocuments: 'No',
  };
  assert.equal(validateHouseholdStep(5, profile).isValid, true);

  assert.equal(validateHouseholdStep(9, profile).isValid, false);
  profile.consentAccepted = true;
  assert.equal(validateHouseholdStep(9, profile).isValid, true);
  assert.equal(calculateStepProgressPercent(1, 9), 11);
  assert.equal(calculateStepProgressPercent(9, 9), 100);
});

test('validates email and password strength criteria accurately', () => {
  assert.equal(isValidEmail('citizen@example.in'), true);
  assert.equal(isValidEmail('invalid-email'), false);

  const weak = evaluatePasswordStrength('abc');
  assert.equal(weak.isValid, false);
  assert.equal(weak.score, 1);

  const strong = evaluatePasswordStrength('JanSarthi@2026');
  assert.equal(strong.isValid, true);
  assert.equal(strong.score, 5);
  assert.equal(strong.label, 'Very Strong');

  const regErrors = validateRegistrationInput({
    fullName: 'Rohit Kumar',
    email: 'rohit@example.in',
    password: 'JanSarthi@2026',
    confirmPassword: 'Mismatch@2026',
  });
  assert.ok(regErrors.confirmPassword);
});

test('filters and sorts schemes by query, type, category, state, and beneficiary', () => {
  const sampleSchemes: Scheme[] = [
    {
      id: 'pm-kisan',
      slug: 'pm-kisan',
      name: 'PM Kisan Samman Nidhi',
      ministry: 'Ministry of Agriculture & Farmers Welfare',
      schemeType: 'Central',
      categorySlug: 'agriculture',
      categoryName: 'Agriculture',
      shortDescription: 'Direct income support to farmer families.',
      fullDescription: 'Full desc',
      benefits: ['₹6,000 per year'],
      eligibilityCriteria: ['Small and marginal farmers'],
      beneficiaryGroups: ['Farmers', 'Rural Households'],
      howToApply: ['Apply online'],
      lastUpdated: '2026-07-26',
      featured: true,
    },
    {
      id: 'bsky-odisha',
      slug: 'bsky-odisha',
      name: 'Biju Swasthya Kalyan Yojana',
      ministry: 'Department of Health & Family Welfare, Odisha',
      schemeType: 'State',
      stateSlug: 'odisha',
      stateName: 'Odisha',
      categorySlug: 'health',
      categoryName: 'Health',
      shortDescription: 'Cashless healthcare coverage for families in Odisha.',
      fullDescription: 'Full desc',
      benefits: ['Cashless health coverage'],
      eligibilityCriteria: ['Residents of Odisha'],
      beneficiaryGroups: ['Families', 'Women'],
      howToApply: ['Visit empanelled hospital'],
      lastUpdated: '2026-07-28',
      featured: false,
    },
  ];

  const farmerSearch = filterAndSortSchemes(sampleSchemes, { query: 'farmer' });
  assert.equal(farmerSearch.totalCount, 1);
  assert.equal(farmerSearch.items[0].id, 'pm-kisan');

  const stateFilter = filterAndSortSchemes(sampleSchemes, {
    schemeType: 'State',
    stateSlug: 'odisha',
  });
  assert.equal(stateFilter.totalCount, 1);
  assert.equal(stateFilter.items[0].id, 'bsky-odisha');

  const sortedNewest = filterAndSortSchemes(sampleSchemes, { sortBy: 'newest' });
  assert.equal(sortedNewest.items[0].id, 'bsky-odisha');
});

function catalogueScheme(id: string, name: string, sourceId: string): Scheme {
  return {
    id,
    sourceId,
    slug: id.toLowerCase(),
    name,
    ministry: 'Government of India',
    schemeType: 'Central',
    categorySlug: 'social-security',
    categoryName: 'Social Security',
    shortDescription: name,
    fullDescription: name,
    benefits: [],
    eligibilityCriteria: [],
    beneficiaryGroups: [],
    howToApply: [],
    lastUpdated: '',
  };
}

test('resolves recommendation slugs, scheme codes, names, and numeric ids to one catalogue row', () => {
  const catalogue = [
    catalogueScheme('PMKISAN', 'Pradhan Mantri Kisan Samman Nidhi', '17'),
    catalogueScheme('PMJAY', 'Ayushman Bharat Pradhan Mantri Jan Arogya Yojana', '3'),
    catalogueScheme('PMUY', 'Pradhan Mantri Ujjwala Yojana', '21'),
    catalogueScheme('PMAYG', 'Pradhan Mantri Awas Yojana - Gramin', '12'),
    catalogueScheme('PMAYU', 'Pradhan Mantri Awas Yojana - Urban', '13'),
    catalogueScheme('NSP', 'National Scholarship Portal Scholarships', '9'),
    catalogueScheme('PMMVY', 'Pradhan Mantri Matru Vandana Yojana', '18'),
    catalogueScheme('PMVISHWAKARMA', 'PM Vishwakarma', '11'),
    catalogueScheme('MGNREGA', 'Mahatma Gandhi National Rural Employment Guarantee Act', '8'),
    catalogueScheme('PMFBY', 'Pradhan Mantri Fasal Bima Yojana', '15'),
    catalogueScheme('AICTEPRAGATI', 'AICTE Pragati Scholarship', '1'),
  ];

  const resolved = [
    'pm-kisan-samman-nidhi',
    'PMKISAN',
    'pmkisan',
    'Pradhan Mantri Kisan Samman Nidhi',
    '17',
  ].map((key) => findSchemeByIdentity(catalogue, key)?.id);
  assert.deepEqual(resolved, ['PMKISAN', 'PMKISAN', 'PMKISAN', 'PMKISAN', 'PMKISAN']);

  assert.equal(findSchemeByIdentity(catalogue, 'ayushman-bharat-pm-jay')?.id, 'PMJAY');
  assert.equal(findSchemeByIdentity(catalogue, 'pm-ujjwala-yojana')?.id, 'PMUY');
  assert.equal(findSchemeByIdentity(catalogue, 'pm-awas-yojana-gramin')?.id, 'PMAYG');
  assert.equal(findSchemeByIdentity(catalogue, 'pm-awas-yojana-urban')?.id, 'PMAYU');
  assert.equal(findSchemeByIdentity(catalogue, 'national-scholarship-portal-post-matric')?.id, 'NSP');
  assert.equal(findSchemeByIdentity(catalogue, 'pm-matru-vandana-yojana')?.id, 'PMMVY');
  assert.equal(findSchemeByIdentity(catalogue, 'pm-vishwakarma-yojana')?.id, 'PMVISHWAKARMA');
  assert.equal(findSchemeByIdentity(catalogue, 'mgnrega')?.id, 'MGNREGA');
  assert.equal(findSchemeByIdentity(catalogue, 'pm-fasal-bima-yojana')?.id, 'PMFBY');
  assert.equal(findSchemeByIdentity(catalogue, 'aicte-pragati-scholarship')?.id, 'AICTEPRAGATI');

  assert.equal(findSchemeByIdentity(catalogue, 'pm-mudra-yojana'), null);
  assert.equal(findSchemeByIdentity(catalogue, 'pm-awas'), null);
  assert.equal(findSchemeByIdentity(catalogue, 'scholarship'), null);
});
