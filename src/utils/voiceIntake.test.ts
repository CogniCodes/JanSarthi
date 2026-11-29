import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_CODES, type Lang } from '../i18n/messages';
import { MOCK_STATES_AND_UTS } from '../mock/statesData';
import { createInitialHouseholdProfile } from './householdCalculations';
import { SPEECH_LANG_TAGS, toSpeechLang } from './speechLanguage';
import {
  VOICE_EXAMPLES,
  applyVoiceFields,
  buildSpokenConfirmation,
  parseHouseholdUtterance,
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

test('spoken confirmation uses the selected language and does not claim to be Gemini', () => {
  const parsed = parseHouseholdUtterance(VOICE_EXAMPLES.hi, MOCK_STATES_AND_UTS);
  const text = buildSpokenConfirmation('hi', parsed);
  assert.match(text, /34/);
  assert.match(text, /180000/);
  assert.match(text, /महाराष्ट्र|Maharashtra/);
  assert.equal(text.toLowerCase().includes('gemini'), false);
  assert.match(text, /उम्र/);
});
