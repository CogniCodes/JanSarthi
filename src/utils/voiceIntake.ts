import type { Lang } from '../i18n/messages';
import { MOCK_STATES_AND_UTS } from '../mock/statesData';
import type {
  HouseholdProfile,
  IncomePeriod,
  IncomeSourceOption,
  OccupationOption,
  StateInfo,
} from '../types';
import { syncOccupationsWithMembers } from './householdCalculations';

export interface ParsedHouseholdVoice {
  age: number | null;
  income: number | null;
  incomePeriod: IncomePeriod;
  stateSlug: string | null;
  stateName: string | null;
  occupation: OccupationOption | null;
  missing: Array<'age' | 'income' | 'state' | 'occupation'>;
}

/** Example the citizen can say. Each one parses to age 34, Maharashtra, farmer, income 180000. */
export const VOICE_EXAMPLES: Record<Lang, string> = {
  en: 'I am 34 years old. My annual income is 180000 rupees. I live in Maharashtra. I work as a farmer.',
  hi: 'मेरी उम्र 34 साल है। मेरी सालाना आय 180000 रुपये है। मैं महाराष्ट्र में रहता हूँ। मैं किसान हूँ।',
  mr: 'माझे वय 34 वर्ष आहे। माझे वार्षिक उत्पन्न 180000 रुपये आहे। मी महाराष्ट्रमध्ये राहतो। मी शेतकरी आहे।',
  bn: 'আমার বয়স 34 বছর। আমার বাৎসরিক আয় 180000 টাকা। আমি মহারাষ্ট্রে থাকি। আমি কৃষক।',
  ta: 'என் வயது 34. என் ஆண்டு வருமானம் 180000 ரூபாய். நான் மகாராஷ்டிராவில் இருக்கிறேன். நான் விவசாயி.',
  te: 'నా వయసు 34 సంవత్సరాలు. నా వార్షిక ఆదాయం 180000 రూపాయలు. నేను మహారాష్ట్రలో ఉంటాను. నేను రైతును.',
  gu: 'મારી ઉંમર 34 વર્ષ છે. મારી વાર્ષિક આવક 180000 રૂપિયા છે. હું મહારાષ્ટ્રમાં રહું છું. હું ખેડૂત છું.',
  kn: 'ನನ್ನ ವಯಸ್ಸು 34 ವರ್ಷ. ನನ್ನ ವಾರ್ಷಿಕ ಆದಾಯ 180000 ರೂಪಾಯಿ. ನಾನು ಮಹಾರಾಷ್ಟ್ರದಲ್ಲಿದ್ದೇನೆ. ನಾನು ರೈತ.',
  ml: 'എന്റെ വയസ്സ് 34. എന്റെ വാർഷിക വരുമാനം 180000 രൂപ. ഞാൻ മഹാരാഷ്ട്രയിൽ ആണ്. ഞാൻ കർഷകൻ ആണ്.',
  or: 'ମୋ ବୟସ 34 ବର୍ଷ। ମୋ ବାର୍ଷିକ ଆୟ 180000 ଟଙ୍କା। ମୁଁ ମହାରାଷ୍ଟ୍ରରେ ରହେ। ମୁଁ କୃଷକ।',
  pa: 'ਮੇਰੀ ਉਮਰ 34 ਸਾਲ ਹੈ। ਮੇਰੀ ਸਾਲਾਨਾ ਆਮਦਨ 180000 ਰੁਪਏ ਹੈ। ਮੈਂ ਮਹਾਰਾਸ਼ਟਰ ਵਿੱਚ ਰਹਿੰਦਾ ਹਾਂ। ਮੈਂ ਕਿਸਾਨ ਹਾਂ।',
  as: 'মোৰ বয়স 34 বছৰ। মোৰ বাৰ্ষিক উপাৰ্জন 180000 টকা। মই মহাৰাষ্ট্ৰত থাকোঁ। মই খেতিয়ক।',
};

const STATE_ALIASES: Array<[string, string]> = [
  ['आंध्र प्रदेश', 'andhra-pradesh'],
  ['अरुणाचल प्रदेश', 'arunachal-pradesh'],
  ['असम', 'assam'],
  ['बिहार', 'bihar'],
  ['छत्तीसगढ़', 'chhattisgarh'],
  ['छत्तीसगढ', 'chhattisgarh'],
  ['गोवा', 'goa'],
  ['गुजरात', 'gujarat'],
  ['हरियाणा', 'haryana'],
  ['हिमाचल प्रदेश', 'himachal-pradesh'],
  ['झारखंड', 'jharkhand'],
  ['झारखण्ड', 'jharkhand'],
  ['कर्नाटक', 'karnataka'],
  ['केरल', 'kerala'],
  ['मध्य प्रदेश', 'madhya-pradesh'],
  ['महाराष्ट्र', 'maharashtra'],
  ['मणिपुर', 'manipur'],
  ['मेघालय', 'meghalaya'],
  ['मिजोरम', 'mizoram'],
  ['नागालैंड', 'nagaland'],
  ['नागालैण्ड', 'nagaland'],
  ['ओडिशा', 'odisha'],
  ['उड़ीसा', 'odisha'],
  ['पंजाब', 'punjab'],
  ['राजस्थान', 'rajasthan'],
  ['सिक्किम', 'sikkim'],
  ['तमिलनाडु', 'tamil-nadu'],
  ['तमिल नाडु', 'tamil-nadu'],
  ['तेलंगाना', 'telangana'],
  ['त्रिपुरा', 'tripura'],
  ['उत्तर प्रदेश', 'uttar-pradesh'],
  ['उत्तराखंड', 'uttarakhand'],
  ['उत्तराखण्ड', 'uttarakhand'],
  ['पश्चिम बंगाल', 'west-bengal'],
  ['दिल्ली', 'delhi'],
  ['नयी दिल्ली', 'delhi'],
  ['नई दिल्ली', 'delhi'],
  ['জম্মু ও কাশ্মীর', 'jammu-and-kashmir'],
  ['মহারাষ্ট্র', 'maharashtra'],
  ['மகாராஷ்டிரா', 'maharashtra'],
  ['మహారాష్ట్ర', 'maharashtra'],
  ['મહારાષ્ટ્ર', 'maharashtra'],
  ['ಮಹಾರಾಷ್ಟ್ರ', 'maharashtra'],
  ['മഹാരാഷ്ട്ര', 'maharashtra'],
  ['ମହାରାଷ୍ଟ୍ର', 'maharashtra'],
  ['ਮਹਾਰਾਸ਼ਟਰ', 'maharashtra'],
  ['মহাৰাষ্ট্ৰ', 'maharashtra'],
  ['west bengal', 'west-bengal'],
  ['tamil nadu', 'tamil-nadu'],
  ['uttar pradesh', 'uttar-pradesh'],
  ['madhya pradesh', 'madhya-pradesh'],
  ['andhra pradesh', 'andhra-pradesh'],
  ['himachal pradesh', 'himachal-pradesh'],
  ['arunachal pradesh', 'arunachal-pradesh'],
  ['jammu and kashmir', 'jammu-and-kashmir'],
  ['new delhi', 'delhi'],
  ['delhi', 'delhi'],
  ['orissa', 'odisha'],
  ['odisha', 'odisha'],
];

const OCCUPATION_KEYWORDS: Array<[string, OccupationOption]> = [
  ['government employee', 'Government employee'],
  ['private employee', 'Private employee'],
  ['daily wage worker', 'Daily wage worker'],
  ['daily wage', 'Daily wage worker'],
  ['business owner', 'Business owner'],
  ['self-employed', 'Self-employed'],
  ['self employed', 'Self-employed'],
  ['shopkeeper', 'Business owner'],
  ['सरकारी कर्मचारी', 'Government employee'],
  ['निजी नौकरी', 'Private employee'],
  ['दिहाड़ी', 'Daily wage worker'],
  ['व्यापारी', 'Business owner'],
  ['गृहिणी', 'Homemaker'],
  ['घर का काम', 'Homemaker'],
  ['बेरोजगार', 'Unemployed'],
  ['सेवानिवृत्त', 'Retired'],
  ['विद्यार्थी', 'Student'],
  ['मजदूर', 'Labourer'],
  ['किसान', 'Farmer'],
  ['शेतकरी', 'Farmer'],
  ['কৃষক', 'Farmer'],
  ['விவசாயி', 'Farmer'],
  ['రైతు', 'Farmer'],
  ['ખેડૂત', 'Farmer'],
  ['ರೈತ', 'Farmer'],
  ['കർഷകൻ', 'Farmer'],
  ['କୃଷକ', 'Farmer'],
  ['ਕਿਸਾਨ', 'Farmer'],
  ['খেতিয়ক', 'Farmer'],
  ['housewife', 'Homemaker'],
  ['homemaker', 'Homemaker'],
  ['labourer', 'Labourer'],
  ['laborer', 'Labourer'],
  ['unemployed', 'Unemployed'],
  ['retired', 'Retired'],
  ['student', 'Student'],
  ['farmer', 'Farmer'],
  ['business', 'Business owner'],
  ['teacher', 'Other'],
];

const INCOME_KEYWORDS =
  'annual income|वार्षिक आय|सालाना आय|वार्षिक उत्पन्न|বাৎসরিক আয়|ஆண்டு வருமானம்|వార్షిక ఆదాయం|વાર્ષિક આવક|ವಾರ್ಷಿಕ ಆದಾಯ|വാർഷിക വരുമാനം|ବାର୍ଷିକ ଆୟ|ਸਾਲਾਨਾ ਆਮਦਨ|বাৰ্ষিক উপাৰ্জন|income|आय|उत्पन्न|আয়|வருமானம்|ఆదాయం|આવક|ಆದಾಯ|വരുമാനം|ଆୟ|ਆਮਦਨ|উপাৰ্জন|aay';

const AGE_BEFORE =
  /(?:\bage\b|years?\s*old|उम्र|उमर|वय|বয়স|வயது|వయసు|ઉંમર|ವಯಸ್ಸು|വയസ്സ്|ବୟସ|ਉਮਰ)(?:[^\d]{0,16})(\d{1,3})(?!\d)/i;

const AGE_AFTER =
  /(\d{1,3})(?!\d)\s*(?:years?\s*old|year old|yrs\b|साल(?!ा)|वर्ष|বছর|வயது|సంవత్సరాలు|એળ్లు|વર્ષ|ವರ್ಷ|വയസ്സ്|ବର୍ଷ|ਸਾਲ|বছৰ)/i;

const FIELD_LABELS: Record<Lang, Record<'age' | 'income' | 'state' | 'occupation', string>> = {
  en: { age: 'age', income: 'income', state: 'state', occupation: 'occupation' },
  hi: { age: 'उम्र', income: 'आय', state: 'राज्य', occupation: 'पेशा' },
  mr: { age: 'वय', income: 'उत्पन्न', state: 'राज्य', occupation: 'व्यवसाय' },
  bn: { age: 'বয়স', income: 'আয়', state: 'রাজ্য', occupation: 'পেশা' },
  ta: { age: 'வயது', income: 'வருமானம்', state: 'மாநிலம்', occupation: 'தொழில்' },
  te: { age: 'వయసు', income: 'ఆదాయం', state: 'రాష్ట్రం', occupation: 'వృత్తి' },
  gu: { age: 'ઉંમર', income: 'આવક', state: 'રાજ્ય', occupation: 'વ્યવસાય' },
  kn: { age: 'ವಯಸ್ಸು', income: 'ಆದಾಯ', state: 'ರಾಜ್ಯ', occupation: 'ಉದ್ಯೋಗ' },
  ml: { age: 'വയസ്സ്', income: 'വരുമാനം', state: 'സംസ്ഥാനം', occupation: 'തൊഴിൽ' },
  or: { age: 'ବୟସ', income: 'ଆୟ', state: 'ରାଜ୍ୟ', occupation: 'ବୃତ୍ତି' },
  pa: { age: 'ਉਮਰ', income: 'ਆਮਦਨ', state: 'ਰਾਜ', occupation: 'ਕਿੱਤਾ' },
  as: { age: 'বয়স', income: 'উপাৰ্জন', state: 'ৰাজ্য', occupation: 'বৃত্তি' },
};

const MONEY: Record<Lang, { annual: string; monthly: string }> = {
  en: { annual: 'rupees a year', monthly: 'rupees a month' },
  hi: { annual: 'रुपये प्रति वर्ष', monthly: 'रुपये प्रति माह' },
  mr: { annual: 'रुपये प्रति वर्ष', monthly: 'रुपये प्रति महिना' },
  bn: { annual: 'টাকা প্রতি বছর', monthly: 'টাকা প্রতি মাস' },
  ta: { annual: 'ரூபாய் ஒரு வருடத்திற்கு', monthly: 'ரூபாய் ஒரு மாதத்திற்கு' },
  te: { annual: 'రూపాయలు ఏడాదికి', monthly: 'రూపాయలు నెలకు' },
  gu: { annual: 'રૂપિયા દર વર્ષે', monthly: 'રૂપિયા દર મહિને' },
  kn: { annual: 'ರೂಪಾಯಿ ವರ್ಷಕ್ಕೆ', monthly: 'ರೂಪಾಯಿ ತಿಂಗಳಿಗೆ' },
  ml: { annual: 'രൂപ ഒരു വർഷം', monthly: 'രൂപ ഒരു മാസം' },
  or: { annual: 'ଟଙ୍କା ପ୍ରତି ବର୍ଷ', monthly: 'ଟଙ୍କା ପ୍ରତି ମାସ' },
  pa: { annual: 'ਰੁਪਏ ਪ੍ਰਤੀ ਸਾਲ', monthly: 'ਰੁਪਏ ਪ੍ਰਤੀ ਮਹੀਨਾ' },
  as: { annual: 'টকা প্ৰতি বছৰে', monthly: 'টকা প্ৰতি মাহে' },
};

const FULL: Record<Lang, (age: string, income: string, state: string, occupation: string) => string> = {
  en: (age, income, state, occupation) =>
    `I understood your age as ${age}, income as ${income}, state as ${state}, and occupation as ${occupation}. Please review these details before saving.`,
  hi: (age, income, state, occupation) =>
    `मैंने आपकी उम्र ${age} साल, आय ${income}, राज्य ${state}, और पेशा ${occupation} समझा है। कृपया सहेजने से पहले इन विवरणों की जाँच करें।`,
  mr: (age, income, state, occupation) =>
    `मी तुमचे वय ${age} वर्ष, उत्पन्न ${income}, राज्य ${state}, आणि व्यवसाय ${occupation} समजलो. जतन करण्यापूर्वी तपासा.`,
  bn: (age, income, state, occupation) =>
    `আমি আপনার বয়স ${age} বছর, আয় ${income}, রাজ্য ${state}, এবং পেশা ${occupation} বুঝেছি। সেভ করার আগে দেখে নিন।`,
  ta: (age, income, state, occupation) =>
    `உங்கள் வயது ${age}, வருமானம் ${income}, மாநிலம் ${state}, தொழில் ${occupation} என்று புரிந்துகொண்டேன். சேமிக்கும் முன் பார்க்கவும்.`,
  te: (age, income, state, occupation) =>
    `మీ వయసు ${age}, ఆదాయం ${income}, రాష్ట్రం ${state}, వృత్తి ${occupation} అని అర్థమైంది. సేవ్ చేసే ముందు చూసుకోండి.`,
  gu: (age, income, state, occupation) =>
    `તમારી ઉંમર ${age} વર્ષ, આવક ${income}, રાજ્ય ${state}, અને વ્યવસાય ${occupation} સમજ્યો. સાચવતા પહેલાં ચકાસો.`,
  kn: (age, income, state, occupation) =>
    `ನಿಮ್ಮ ವಯಸ್ಸು ${age}, ಆದಾಯ ${income}, ರಾಜ್ಯ ${state}, ಉದ್ಯೋಗ ${occupation} ಎಂದು ಅರ್ಥಮಾಡಿಕೊಂಡೆ. ಉಳಿಸುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.`,
  ml: (age, income, state, occupation) =>
    `നിങ്ങളുടെ വയസ്സ് ${age}, വരുമാനം ${income}, സംസ്ഥാനം ${state}, തൊഴിൽ ${occupation} എന്ന് മനസ്സിലായി. സേവ് ചെയ്യും മുമ്പ് പരിശോധിക്കുക.`,
  or: (age, income, state, occupation) =>
    `ଆପଣଙ୍କ ବୟସ ${age} ବର୍ଷ, ଆୟ ${income}, ରାଜ୍ୟ ${state}, ବୃତ୍ତି ${occupation} ବୁଝିଛି। ସେଭ୍ କରିବା ପୂର୍ବରୁ ଦେଖନ୍ତୁ।`,
  pa: (age, income, state, occupation) =>
    `ਮੈਂ ਤੁਹਾਡੀ ਉਮਰ ${age} ਸਾਲ, ਆਮਦਨ ${income}, ਰਾਜ ${state}, ਅਤੇ ਕਿੱਤਾ ${occupation} ਸਮਝੀ। ਸੇਵ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਜਾਂਚ ਲਵੋ।`,
  as: (age, income, state, occupation) =>
    `আপোনাৰ বয়স ${age} বছৰ, উপাৰ্জন ${income}, ৰাজ্য ${state}, আৰু বৃত্তি ${occupation} বুজিছোঁ। সংৰক্ষণৰ আগতে চাওক।`,
};

const NONE: Record<Lang, string> = {
  en: 'I could not catch your age, income, state, or occupation. Please say them again, or type them in the form.',
  hi: 'उम्र, आय, राज्य या पेशा समझ नहीं आया। कृपया फिर से बोलें, या फॉर्म में लिखें।',
  mr: 'वय, उत्पन्न, राज्य किंवा व्यवसाय समजला नाही. कृपया पुन्हा बोला, किंवा फॉर्ममध्ये लिहा.',
  bn: 'বয়স, আয়, রাজ্য বা পেশা বোঝা যায়নি। আবার বলুন, অথবা ফর্মে লিখুন।',
  ta: 'வயது, வருமானம், மாநிலம் அல்லது தொழில் புரியவில்லை. மீண்டும் சொல்லுங்கள், அல்லது படிவத்தில் எழுதுங்கள்.',
  te: 'వయసు, ఆదాయం, రాష్ట్రం లేదా వృత్తి అర్థం కాలేదు. మళ్లీ చెప్పండి, లేదా ఫారమ్‌లో రాయండి.',
  gu: 'ઉંમર, આવક, રાજ્ય અથવા વ્યવસાય સમજાયું નહીં. ફરી બોલો, અથવા ફોર્મમાં લખો.',
  kn: 'ವಯಸ್ಸು, ಆದಾಯ, ರಾಜ್ಯ ಅಥವಾ ಉದ್ಯೋಗ ಅರ್ಥವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಹೇಳಿ, ಅಥವಾ ಫಾರ್ಮ್‌ನಲ್ಲಿ ಬರೆಯಿರಿ.',
  ml: 'വയസ്സ്, വരുമാനം, സംസ്ഥാനം അല്ലെങ്കിൽ തൊഴിൽ മനസ്സിലായില്ല. വീണ്ടും പറയുക, അല്ലെങ്കിൽ ഫോമിൽ എഴുതുക.',
  or: 'ବୟସ, ଆୟ, ରାଜ୍ୟ କିମ୍ବା ବୃତ୍ତି ବୁଝାପଡ଼ିଲା ନାହିଁ। ପୁଣି କୁହନ୍ତୁ, କିମ୍ବା ଫର୍ମରେ ଲେଖନ୍ତୁ।',
  pa: 'ਉਮਰ, ਆਮਦਨ, ਰਾਜ ਜਾਂ ਕਿੱਤਾ ਸਮਝ ਨਹੀਂ ਆਈ। ਫਿਰ ਬੋਲੋ, ਜਾਂ ਫਾਰਮ ਵਿੱਚ ਲਿਖੋ।',
  as: 'বয়স, উপাৰ্জন, ৰাজ্য বা বৃত্তি বুজা নগ’ল। আকৌ কওক, বা ফৰ্মত লিখক।',
};

const HEARD: Record<Lang, (bits: string) => string> = {
  en: (bits) => `I understood ${bits}.`,
  hi: (bits) => `मैंने ${bits} समझा।`,
  mr: (bits) => `मी ${bits} समजलो.`,
  bn: (bits) => `আমি ${bits} বুঝেছি।`,
  ta: (bits) => `நான் ${bits} புரிந்துகொண்டேன்.`,
  te: (bits) => `నేను ${bits} అర్థం చేసుకున్నాను.`,
  gu: (bits) => `મેં ${bits} સમજ્યું.`,
  kn: (bits) => `ನಾನು ${bits} ಅರ್ಥಮಾಡಿಕೊಂಡೆ.`,
  ml: (bits) => `ഞാൻ ${bits} മനസ്സിലാക്കി.`,
  or: (bits) => `ମୁଁ ${bits} ବୁଝିଛି।`,
  pa: (bits) => `ਮੈਂ ${bits} ਸਮਝੀ।`,
  as: (bits) => `মই ${bits} বুজিছোঁ।`,
};

const NEED: Record<Lang, (bits: string) => string> = {
  en: (bits) => `Please also tell me your ${bits}.`,
  hi: (bits) => `कृपया ${bits} भी बताएं।`,
  mr: (bits) => `कृपया ${bits} ही सांगा.`,
  bn: (bits) => `অনুগ্রহ করে ${bits}ও বলুন।`,
  ta: (bits) => `தயவுசெய்து ${bits}யும் சொல்லுங்கள்.`,
  te: (bits) => `దయచేసి ${bits} కూడా చెప్పండి.`,
  gu: (bits) => `કૃપા કરીને ${bits} પણ કહો.`,
  kn: (bits) => `ದಯವಿಟ್ಟು ${bits} ಕೂಡ ಹೇಳಿ.`,
  ml: (bits) => `ദയവായി ${bits} കൂടി പറയുക.`,
  or: (bits) => `ଦୟାକରି ${bits} ମଧ୍ୟ କୁହନ୍ତୁ।`,
  pa: (bits) => `ਕਿਰਪਾ ਕਰਕੇ ${bits} ਵੀ ਦੱਸੋ।`,
  as: (bits) => `অনুগ্ৰহ কৰি ${bits}ও কওক।`,
};

function foldDigits(input: string): string {
  const groups = [
    '०१२३४५६७८९',
    '০১২৩৪৫৬৭৮৯',
    '੦੧੨੩੪੫੬੭੮੯',
    '૦૧૨૩૪૫૬૭૮૯',
    '೦೧೨೩೪೫೬೭೮೯',
    '൦൧൨൩൪൫൬൭൮൯',
    '୦୧୨୩୪୫୬୭୮୯',
    '௦௧௨௩௪௫௬௭௮௯',
    '౦౧౨౩౪౫౬౭౮౯',
  ];
  let out = input;
  for (const group of groups) {
    const chars = Array.from(group);
    chars.forEach((digit, index) => {
      out = out.split(digit).join(String(index));
    });
  }
  return out;
}

function normalize(input: string): string {
  return foldDigits(input)
    .replace(/(\d),(?=\d)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function includesPhrase(text: string, phrase: string): boolean {
  const needle = phrase.toLowerCase();
  // Inflected Indian-language words keep the keyword as a prefix ("రైతును").
  // Short English names such as Goa still need a boundary so they do not match inside another word.
  const ascii = /^[\u0000-\u007f]+$/.test(needle);
  if (!ascii || needle.length >= 5) return text.includes(needle);
  const pattern = new RegExp(
    `(?:^|[^\\p{L}\\p{N}])${escapeReg(needle)}(?:$|[^\\p{L}\\p{N}])`,
    'u'
  );
  return pattern.test(text);
}

function catalogue(states: StateInfo[]): StateInfo[] {
  return states.length > 0 ? states : MOCK_STATES_AND_UTS;
}

function matchState(
  text: string,
  states: StateInfo[]
): { slug: string; name: string } | null {
  const list = catalogue(states);
  const candidates: Array<{ phrase: string; slug: string; name: string }> = [];
  for (const state of list) {
    candidates.push({ phrase: state.name, slug: state.slug, name: state.name });
    candidates.push({
      phrase: state.slug.replace(/-/g, ' '),
      slug: state.slug,
      name: state.name,
    });
  }
  for (const [phrase, slug] of STATE_ALIASES) {
    const state = list.find((item) => item.slug === slug);
    if (state) candidates.push({ phrase, slug, name: state.name });
  }
  candidates.sort((a, b) => b.phrase.length - a.phrase.length);
  for (const candidate of candidates) {
    if (candidate.phrase.length < 3) continue;
    if (includesPhrase(text, candidate.phrase)) {
      return { slug: candidate.slug, name: candidate.name };
    }
  }
  return null;
}

function matchOccupation(text: string): OccupationOption | null {
  const ranked = [...OCCUPATION_KEYWORDS].sort((a, b) => b[0].length - a[0].length);
  for (const [phrase, option] of ranked) {
    if (includesPhrase(text, phrase)) return option;
  }
  return null;
}

function incomePeriodNear(text: string, start: number, end: number): IncomePeriod {
  const window = text.slice(Math.max(0, start - 40), Math.min(text.length, end + 40));
  if (/month|monthly|महिन|माह|মাস|மாத|నెల|મહિન|ತಿಂಗಳ|മാസം|ମାସ|ਮਹੀਨ|মাহ/i.test(window)) {
    return 'monthly';
  }
  return 'annual';
}

function extractIncome(
  text: string
): { amount: number; period: IncomePeriod; start: number; end: number } | null {
  const keyword = new RegExp(`(?:${INCOME_KEYWORDS})(?:[^\\d]{0,24})(\\d+(?:\\.\\d+)?)`, 'i');
  const lakh = /(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|लाख|లక్ష|லட்ச|লাখ|લાખ|ಲಕ್ಷ|ലക്ഷ|ଲକ୍ଷ|ਲੱਖ)/i;
  const crore = /(\d+(?:\.\d+)?)\s*(?:crore|crores|करोड़|కోటి)/i;
  const keywordMatch = keyword.exec(text);
  const lakhMatch = lakh.exec(text);
  const croreMatch = crore.exec(text);
  const chosen = keywordMatch ?? croreMatch ?? lakhMatch;
  if (!chosen || chosen.index == null) return null;
  const raw = Number(chosen[1]);
  if (!Number.isFinite(raw) || raw <= 0) return null;
  let amount = raw;
  const full = chosen[0].toLowerCase();
  if (croreMatch && chosen === croreMatch) amount = Math.round(raw * 10000000);
  else if (lakhMatch && chosen === lakhMatch) amount = Math.round(raw * 100000);
  else if (/lakh|lac|लाख|లక్ష|லட்ச|লাখ|લાખ|ಲಕ್ಷ|ലക്ഷ|ଲକ୍ଷ|ਲੱਖ/.test(full)) {
    amount = Math.round(raw * 100000);
  }
  if (amount > 100000000) return null;
  const start = chosen.index;
  const end = start + chosen[0].length;
  return { amount: Math.round(amount), period: incomePeriodNear(text, start, end), start, end };
}

function extractAge(text: string): number | null {
  const match = AGE_BEFORE.exec(text) ?? AGE_AFTER.exec(text);
  if (!match) return null;
  const age = Number(match[1]);
  if (!Number.isInteger(age) || age < 0 || age > 120) return null;
  return age;
}

function finalize(partial: Omit<ParsedHouseholdVoice, 'missing'>): ParsedHouseholdVoice {
  const missing: ParsedHouseholdVoice['missing'] = [];
  if (partial.age == null) missing.push('age');
  if (partial.income == null) missing.push('income');
  if (!partial.stateSlug) missing.push('state');
  if (!partial.occupation) missing.push('occupation');
  return { ...partial, missing };
}

export function parseHouseholdUtterance(
  transcript: string,
  states: StateInfo[] = MOCK_STATES_AND_UTS
): ParsedHouseholdVoice {
  const text = normalize(transcript);
  const income = extractIncome(text);
  const masked = income
    ? `${text.slice(0, income.start)} ${text.slice(income.end)}`
    : text;
  const age = extractAge(masked);
  const state = matchState(text, states);
  const occupation = matchOccupation(text);
  return finalize({
    age,
    income: income?.amount ?? null,
    incomePeriod: income?.period ?? 'annual',
    stateSlug: state?.slug ?? null,
    stateName: state?.name ?? null,
    occupation,
  });
}

export function parseStructuredVoiceFields(
  input: {
    age?: number | null;
    income?: number | null;
    state?: string | null;
    occupation?: string | null;
  },
  states: StateInfo[] = MOCK_STATES_AND_UTS
): ParsedHouseholdVoice {
  const age =
    typeof input.age === 'number' && input.age >= 0 && input.age <= 120 ? Math.round(input.age) : null;
  const income =
    typeof input.income === 'number' && input.income > 0 && input.income <= 100000000
      ? Math.round(input.income)
      : null;
  const state = input.state ? matchState(normalize(input.state), states) : null;
  const occupation = input.occupation ? matchOccupation(normalize(input.occupation)) : null;
  return finalize({
    age,
    income,
    incomePeriod: 'annual',
    stateSlug: state?.slug ?? null,
    stateName: state?.name ?? null,
    occupation,
  });
}

export function mergeParsedVoice(
  preferred: ParsedHouseholdVoice,
  fallback: ParsedHouseholdVoice
): ParsedHouseholdVoice {
  const usePreferredState = Boolean(preferred.stateSlug);
  const usePreferredIncome = preferred.income != null;
  return finalize({
    age: preferred.age ?? fallback.age,
    income: preferred.income ?? fallback.income,
    incomePeriod: usePreferredIncome ? preferred.incomePeriod : fallback.incomePeriod,
    stateSlug: usePreferredState ? preferred.stateSlug : fallback.stateSlug,
    stateName: usePreferredState ? preferred.stateName : fallback.stateName,
    occupation: preferred.occupation ?? fallback.occupation,
  });
}

function employmentFor(occupation: OccupationOption): HouseholdProfile['occupations'][number]['employmentStatus'] {
  switch (occupation) {
    case 'Student':
      return 'Student';
    case 'Homemaker':
      return 'Homemaker';
    case 'Retired':
      return 'Retired';
    case 'Unemployed':
      return 'Unemployed';
    case 'Farmer':
    case 'Self-employed':
    case 'Business owner':
      return 'Self-employed';
    default:
      return 'Employed';
  }
}

function incomeSourceFor(occupation: OccupationOption): IncomeSourceOption {
  switch (occupation) {
    case 'Farmer':
      return 'Farming';
    case 'Business owner':
    case 'Self-employed':
      return 'Business';
    case 'Labourer':
    case 'Daily wage worker':
      return 'Labour';
    case 'Retired':
      return 'Pension';
    case 'Government employee':
    case 'Private employee':
      return 'Salary';
    default:
      return 'Other';
  }
}

export function applyVoiceFields(
  profile: HouseholdProfile,
  parsed: ParsedHouseholdVoice
): HouseholdProfile {
  const headId = profile.householdHeadMemberId || profile.members[0]?.id;
  if (!headId) return profile;

  const members = profile.members.map((member) => {
    if (member.id !== headId || parsed.age == null) return member;
    return { ...member, age: parsed.age };
  });

  const occupations = syncOccupationsWithMembers(members, profile.occupations).map((record) => {
    if (record.memberId !== headId) return record;
    const occupation = parsed.occupation || record.occupation;
    const income =
      parsed.income == null
        ? record.income
        : {
            ...record.income,
            amount: parsed.income,
            period: parsed.incomePeriod,
            source: occupation ? incomeSourceFor(occupation) : record.income.source,
            notApplicableOrUnknown: false,
          };
    return {
      ...record,
      occupation,
      employmentStatus: parsed.occupation ? employmentFor(parsed.occupation) : record.employmentStatus,
      income,
    };
  });

  let locations = profile.locations;
  if (parsed.stateSlug) {
    const permanent = {
      ...locations.permanent,
      stateSlug: parsed.stateSlug,
      stateName: parsed.stateName ?? locations.permanent.stateName,
    };
    locations = {
      ...locations,
      permanent,
      current: locations.currentSameAsPermanent ? { ...permanent } : locations.current,
    };
  }

  return { ...profile, members, occupations, locations };
}

function joinList(lang: Lang, items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (lang === 'en') {
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
  }
  return items.join(', ');
}

export function buildSpokenConfirmation(lang: Lang, parsed: ParsedHouseholdVoice): string {
  if (parsed.missing.length === 4) return NONE[lang];
  const money = MONEY[lang][parsed.incomePeriod];
  if (parsed.missing.length === 0 && parsed.age != null && parsed.income != null) {
    return FULL[lang](
      String(parsed.age),
      `${parsed.income} ${money}`,
      parsed.stateName ?? '',
      parsed.occupation ?? ''
    );
  }

  const labels = FIELD_LABELS[lang];
  const heard: string[] = [];
  if (parsed.age != null) heard.push(`${labels.age} ${parsed.age}`);
  if (parsed.income != null) heard.push(`${labels.income} ${parsed.income} ${money}`);
  if (parsed.stateName) heard.push(`${labels.state} ${parsed.stateName}`);
  if (parsed.occupation) heard.push(`${labels.occupation} ${parsed.occupation}`);
  const needed = parsed.missing.map((field) => labels[field]);
  return `${HEARD[lang](joinList(lang, heard))} ${NEED[lang](joinList(lang, needed))}`.trim();
}
