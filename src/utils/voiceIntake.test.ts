import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_CODES, type Lang } from '../i18n/messages';
import { MOCK_STATES_AND_UTS } from '../mock/statesData';
import { createDefaultMember, createInitialHouseholdProfile } from './householdCalculations';
import { SPEECH_LANG_TAGS, toSpeechLang } from './speechLanguage';
import {
  VOICE_EXAMPLES,
  applyVoiceFields,
  buildSpokenConfirmation,
  parseHouseholdUtterance,
  parseStructuredVoiceFields,
} from './voiceIntake';

test('maps every site language to an Indian BCP-47 speech tag', () => {
  for (const code of LANGUAGE_CODES) {
    assert.equal(toSpeechLang(code), SPEECH_LANG_TAGS[code]);
    assert.match(toSpeechLang(code), /-IN$/);
  }
  assert.equal(toSpeechLang('hi'), 'hi-IN');
  assert.equal(toSpeechLang('as'), 'as-IN');
});

test('example sentences in every site language fill age, income, state, and occupation', () => {
  for (const code of LANGUAGE_CODES) {
    const parsed = parseHouseholdUtterance(VOICE_EXAMPLES[code as Lang], MOCK_STATES_AND_UTS);
    assert.equal(parsed.age, 34, code);
    assert.equal(parsed.income, 180000, code);
    assert.equal(parsed.incomePeriod, 'annual', code);
    assert.equal(parsed.stateSlug, 'maharashtra', code);
    assert.equal(parsed.occupation, 'Farmer', code);
    assert.equal(parsed.people.length, 1, code);
    assert.equal(parsed.people[0].relationship, 'self', code);
    assert.deepEqual(parsed.missing, [], code);
  }
});

test('english fixture fills the household head form fields', () => {
  const parsed = parseHouseholdUtterance(
    'I am 34 years old, my annual income is 180000, I live in Maharashtra, and I work as a farmer.',
    MOCK_STATES_AND_UTS
  );
  const next = applyVoiceFields(createInitialHouseholdProfile('user-1'), parsed);
  assert.equal(next.members[0].age, 34);
  assert.equal(next.occupations[0].occupation, 'Farmer');
  assert.equal(next.occupations[0].employmentStatus, 'Self-employed');
  assert.equal(next.occupations[0].income.amount, 180000);
  assert.equal(next.occupations[0].income.period, 'annual');
  assert.equal(next.occupations[0].income.source, 'Farming');
  assert.equal(next.locations.permanent.stateSlug, 'maharashtra');
  assert.equal(next.locations.permanent.stateName, 'Maharashtra');
  assert.equal(next.locations.current.stateSlug, 'maharashtra');
});

const ENGLISH_FAMILY =
  'There are 3 people in my house. I am Ramesh, 34, a farmer in Maharashtra. My annual income is 180000 rupees. My wife Sita is 30. My son Amit is 8.';

const HINDI_FAMILY =
  'मेरे घर में 3 लोग हैं। मैं रमेश हूँ, 34 साल का, महाराष्ट्र में किसान। मेरी सालाना आय 180000 रुपये है। मेरी पत्नी सीता 30 साल की है। मेरा बेटा अमित 8 साल का है।';

test('english family sentence sets member count and each person without inventing jobs', () => {
  const parsed = parseHouseholdUtterance(ENGLISH_FAMILY, MOCK_STATES_AND_UTS);
  assert.equal(parsed.age, 34);
  assert.equal(parsed.income, 180000);
  assert.equal(parsed.stateSlug, 'maharashtra');
  assert.equal(parsed.occupation, 'Farmer');
  assert.equal(parsed.people.length, 3);
  const next = applyVoiceFields(createInitialHouseholdProfile('user-1'), parsed);
  assert.equal(next.members.length, 3);
  assert.equal(next.householdHeadMemberId, 'member-1');
  assert.equal(next.members[0].nameOrRelationship, 'Ramesh (Self)');
  assert.equal(next.members[0].age, 34);
  assert.equal(next.members[0].maritalStatus, 'Married');
  assert.equal(next.members[1].nameOrRelationship, 'Sita (Wife)');
  assert.equal(next.members[1].age, 30);
  assert.equal(next.members[1].gender, 'Female');
  assert.equal(next.members[1].maritalStatus, 'Married');
  assert.equal(next.members[2].nameOrRelationship, 'Amit (Son)');
  assert.equal(next.members[2].age, 8);
  assert.equal(next.members[2].gender, 'Male');
  assert.equal(next.occupations[0].occupation, 'Farmer');
  assert.equal(next.occupations[0].income.amount, 180000);
  assert.equal(next.occupations[0].income.source, 'Farming');
  assert.equal(next.occupations[1].occupation, '');
  assert.equal(next.occupations[1].income.amount, '');
  assert.equal(next.occupations[2].occupation, '');
  assert.equal(next.locations.permanent.stateSlug, 'maharashtra');
});

test('hindi family sentence and hindi number words fill the same household fields', () => {
  const parsed = parseHouseholdUtterance(HINDI_FAMILY, MOCK_STATES_AND_UTS);
  assert.equal(parsed.people.length, 3);
  const next = applyVoiceFields(createInitialHouseholdProfile('user-1'), parsed);
  assert.equal(next.members.length, 3);
  assert.equal(next.members[0].nameOrRelationship, 'रमेश (Self)');
  assert.equal(next.members[0].age, 34);
  assert.equal(next.members[1].nameOrRelationship, 'सीता (Wife)');
  assert.equal(next.members[1].age, 30);
  assert.equal(next.members[1].gender, 'Female');
  assert.equal(next.members[2].nameOrRelationship, 'अमित (Son)');
  assert.equal(next.members[2].age, 8);
  assert.equal(next.occupations[0].occupation, 'Farmer');
  assert.equal(next.occupations[0].income.amount, 180000);
  assert.equal(next.locations.permanent.stateName, 'Maharashtra');

  const words = parseHouseholdUtterance(
    'मेरी उम्र चौंतीस साल है। मेरी सालाना आय 180000 रुपये है। मैं महाराष्ट्र में रहता हूँ। मैं किसान हूँ।',
    MOCK_STATES_AND_UTS
  );
  assert.equal(words.age, 34);
  assert.equal(words.income, 180000);
  assert.equal(words.stateSlug, 'maharashtra');
  assert.equal(words.occupation, 'Farmer');
  assert.equal(words.people.length, 1);
  assert.equal(words.people[0].name, null);
});

test('a sentence about one person keeps a household of one', () => {
  const profile = createInitialHouseholdProfile('user-1');
  profile.members.push(createDefaultMember(2), createDefaultMember(3));
  const parsed = parseHouseholdUtterance(VOICE_EXAMPLES.en, MOCK_STATES_AND_UTS);
  const next = applyVoiceFields(profile, parsed);
  assert.equal(next.members.length, 1);
  assert.equal(next.members[0].nameOrRelationship, 'Self (Applicant)');
  assert.equal(next.members[0].age, 34);
});

test('structured people from the voice service fill hindi names without the local sentence parser', () => {
  const parsed = parseStructuredVoiceFields(
    {
      age: 34,
      income: 180000,
      state: 'महाराष्ट्र',
      occupation: 'किसान',
      people: [
        { name: 'रमेश', relationship: 'self', age: 34, gender: 'Male', occupation: 'Farmer' },
        { name: 'सीता', relationship: 'पत्नी', age: 30, gender: null, occupation: null },
        { name: 'अमित', relationship: 'son', age: 8, gender: null, occupation: null },
      ],
    },
    MOCK_STATES_AND_UTS
  );
  const next = applyVoiceFields(createInitialHouseholdProfile('user-1'), parsed);
  assert.equal(next.members.length, 3);
  assert.equal(next.members[0].nameOrRelationship, 'रमेश (Self)');
  assert.equal(next.members[1].nameOrRelationship, 'सीता (Wife)');
  assert.equal(next.members[1].gender, 'Female');
  assert.equal(next.members[2].age, 8);
  assert.equal(next.occupations[0].occupation, 'Farmer');
  assert.equal(next.locations.permanent.stateSlug, 'maharashtra');
});

test('spoken confirmation uses the selected language and does not claim to be Gemini', () => {
  const parsed = parseHouseholdUtterance(VOICE_EXAMPLES.hi, MOCK_STATES_AND_UTS);
  const text = buildSpokenConfirmation('hi', parsed);
  assert.match(text, /34/);
  assert.match(text, /180000/);
  assert.match(text, /महाराष्ट्र|Maharashtra/);
  assert.equal(text.toLowerCase().includes('gemini'), false);
  assert.match(text, /उम्र/);
});
