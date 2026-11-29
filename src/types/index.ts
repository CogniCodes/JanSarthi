export type SchemeType = 'Central' | 'State';

export interface SchemeFAQ {
  question: string;
  answer: string;
}

export interface Scheme {
  id: string;
  slug: string;
  name: string;
  /** Numeric catalogue id, when the public record also has a scheme code. */
  sourceId?: string;
  ministry: string;
  schemeType: SchemeType;
  stateSlug?: string;
  stateName?: string;
  categorySlug: string;
  categoryName: string;
  shortDescription: string;
  fullDescription: string;
  benefitSummary?: string;
  benefits: string[];
  eligibilityCriteria: string[];
  beneficiaryGroups: string[];
  requiredDocuments?: string[];
  howToApply: string[];
  officialPortalUrl?: string;
  lastUpdated: string;
  featured?: boolean;
  illustrationKey?: 'farmer' | 'health' | 'lpg' | 'education' | 'housing' | 'women' | 'finance' | 'skill';
  faqs?: SchemeFAQ[];
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  schemeCount: number;
  iconKey:
    | 'agriculture'
    | 'education'
    | 'health'
    | 'employment'
    | 'women-child'
    | 'housing'
    | 'social-security'
    | 'finance'
    | 'skill-development'
    | 'infrastructure';
  tintClass: string;
  iconBgClass: string;
  iconColorClass: string;
}

export interface StateInfo {
  slug: string;
  name: string;
  abbreviation: string;
  type: 'State' | 'Union Territory';
  languages: string[];
  schemeCount: number;
  introduction: string;
  districts: string[];
  rationCardCategories: string[];
}

export interface SchemeUpdate {
  id: string;
  schemeId: string;
  schemeName: string;
  stateName?: string;
  updatedDate: string;
  iconType: 'shield' | 'heart' | 'medical' | 'sprout' | 'home';
  summary?: string;
}

export interface PlatformStats {
  totalSchemesLabel: string;
  totalSchemesCount: number;
  totalStatesLabel: string;
  totalStatesCount: number;
  supportedLanguagesLabel: string;
  supportedLanguagesCount: number;
}

export interface DataSourceInfo {
  id: string;
  name: string;
  description: string;
  iconType: 'shield' | 'globe' | 'building' | 'smartphone';
  url?: string;
}

export interface SupportedLanguage {
  code: string;
  label: string;
  nativeLabel: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  hasCompletedHouseholdProfile: boolean;
}

// ==========================================
// Household Information Domain Types (9 Steps)
// ==========================================

export type GenderOption = 'Male' | 'Female' | 'Other' | 'Prefer not to disclose';
export type MaritalStatusOption = 'Unmarried' | 'Married' | 'Widowed' | 'Divorced' | 'Separated' | 'Not Applicable';
export type CasteCategoryOption = 'General' | 'SC' | 'ST' | 'OBC' | 'Other' | 'Prefer not to disclose' | '';
export type YesNoPreferNot = 'Yes' | 'No' | 'Prefer not to disclose' | '';
export type YesNoOption = 'Yes' | 'No' | '';

export interface FamilyMember {
  id: string;
  nameOrRelationship: string;
  age: number | '';
  gender: GenderOption;
  maritalStatus: MaritalStatusOption;
  casteCategory: CasteCategoryOption;
  isStudent: YesNoOption;
  pregnancyStatus: YesNoPreferNot;
  hasDisability: 'Yes' | 'No';
  disabilityPercentage?: number | '';
}

export type OccupationOption =
  | 'Government employee'
  | 'Private employee'
  | 'Farmer'
  | 'Self-employed'
  | 'Business owner'
  | 'Daily wage worker'
  | 'Labourer'
  | 'Homemaker'
  | 'Student'
  | 'Unemployed'
  | 'Retired'
  | 'Other'
  | '';

export type EmploymentStatusOption =
  | 'Employed'
  | 'Self-employed'
  | 'Unemployed'
  | 'Student'
  | 'Homemaker'
  | 'Retired'
  | '';

export type IncomeSourceOption =
  | 'Salary'
  | 'Farming'
  | 'Business'
  | 'Labour'
  | 'Pension'
  | 'Other'
  | '';

export type IncomePeriod = 'monthly' | 'annual';

export interface IncomeRecord {
  amount: number | '';
  period: IncomePeriod;
  source: IncomeSourceOption;
  notApplicableOrUnknown: boolean;
}

export interface OccupationRecord {
  memberId: string;
  occupation: OccupationOption;
  employmentStatus: EmploymentStatusOption;
  income: IncomeRecord;
}

export type BasicNeedsOption =
  | 'Able to meet all basic needs'
  | 'Able to meet essential needs with difficulty'
  | 'Struggles to meet basic needs'
  | '';

export type HouseTypeOption = 'Pucca' | 'Semi-pucca' | 'Kutcha' | '';
export type HouseOwnershipOption = 'Own house' | 'Rented house' | '';

export interface HouseholdConditions {
  basicNeedsStatus: BasicNeedsOption;
  houseType: HouseTypeOption;
  houseOwnership: HouseOwnershipOption;
  numberOfRooms: number | '';
  hasElectricity: YesNoOption;
  hasWater: YesNoOption;
  hasRationCard: 'Yes' | 'No' | 'Not sure' | '';
  rationCardCategory: string;
}

export type AreaClassification = 'Rural' | 'Urban' | '';

export interface AddressPlace {
  locality: string;
  stateSlug: string;
  stateName: string;
  district: string;
  classification: AreaClassification;
}

export interface MemberWorkplace {
  memberId: string;
  place: AddressPlace;
}

export interface LocationDetails {
  permanent: AddressPlace;
  currentSameAsPermanent: boolean;
  current: AddressPlace;
  workplaceApplicable: boolean;
  workplaceSameAsCurrent: boolean;
  workplace: AddressPlace;
  additionalWorkplaces: MemberWorkplace[];
}

// Strictly YES / NO availability only — never uploads or document numbers
export type DocumentAvailabilityValue = 'Yes' | 'No' | '';

export interface GovernmentDocumentAvailability {
  aadhaarCard: DocumentAvailabilityValue;
  casteCertificate: DocumentAvailabilityValue;
  incomeCertificate: DocumentAvailabilityValue;
  domicileCertificate: DocumentAvailabilityValue;
  rationCard: DocumentAvailabilityValue;
  disabilityCertificate: DocumentAvailabilityValue;
  landOwnershipDocuments: DocumentAvailabilityValue;
}

export type BenefitApplicationStatus =
  | 'Applied'
  | 'Approved'
  | 'Pending'
  | 'Rejected'
  | 'Currently receiving benefits'
  | 'Previously received benefits';

export interface AppliedScheme {
  id: string;
  schemeId: string;
  schemeName: string;
  memberId: string;
  applicationStatus: BenefitApplicationStatus;
  currentlyReceiving: boolean;
  previouslyReceived: boolean;
}

export interface ExistingBenefitsData {
  noneOfTheAbove: boolean;
  schemes: AppliedScheme[];
  hasPreviousAssistance: YesNoOption;
  previousAssistanceNotes: string;
}

export type LoanTypeOption =
  | 'Education'
  | 'Agriculture'
  | 'Housing'
  | 'Personal'
  | 'Vehicle'
  | 'Business'
  | 'Other';

export interface LoanRecord {
  id: string;
  memberId: string;
  loanType: LoanTypeOption;
  outstandingAmount?: number | '';
  institutionName?: string;
}

export interface BankAccountAvailability {
  hasBankAccountForBenefits: YesNoOption;
}

export interface LoansAndFinancialStatus {
  hasActiveLoan: YesNoOption;
  loans: LoanRecord[];
  bankAccount: BankAccountAvailability;
}

export type AssetKey =
  | 'bicycle'
  | 'twoWheeler'
  | 'fourWheeler'
  | 'tractor'
  | 'agriculturalLand'
  | 'otherAssets';

export interface VehicleDetail {
  type: 'bicycle' | 'twoWheeler' | 'fourWheeler' | 'tractor';
  count: number;
  ownerMemberId: string;
}

export interface HouseholdAssets {
  noneOfTheAbove: boolean;
  selectedAssets: AssetKey[];
  vehicles: VehicleDetail[];
  ownsAgriculturalLand: YesNoOption;
  landAreaAcres: number | '';
  landOwnershipDetails: string;
  otherAssetsDescription: string;
}

export interface HouseholdProfile {
  userId?: string;
  householdHeadMemberId: string;
  members: FamilyMember[];
  occupations: OccupationRecord[];
  conditions: HouseholdConditions;
  locations: LocationDetails;
  documents: GovernmentDocumentAvailability;
  existingBenefits: ExistingBenefitsData;
  loansAndFinance: LoansAndFinancialStatus;
  assets: HouseholdAssets;
  consentAccepted: boolean;
  lastSavedAt?: string;
  submittedAt?: string;
}

export interface Recommendation {
  id: string;
  scheme: Scheme;
  groupKey:
    | 'household'
    | 'agriculture'
    | 'education'
    | 'healthcare'
    | 'housing'
    | 'finance'
    | 'location';
  groupTitle: string;
  relevantMemberName?: string;
  reasonSummary: string;
  eligibilityNote?: string;
  verificationNotice: string;
}

export interface SchemeFilterParams {
  query?: string;
  schemeType?: 'All' | SchemeType;
  categorySlug?: string;
  stateSlug?: string;
  beneficiary?: string;
  sortBy?: 'relevance' | 'newest' | 'name-asc';
  page?: number;
  pageSize?: number;
}
