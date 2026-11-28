MESSAGES = {
    "en": {
        "welcome": (
            "Welcome to Government Scheme Navigator!\n"
            "To find government schemes matching your profile, log in with your registered email and password."
        ),
        "ask_email": "Please enter your registered email address.",
        "invalid_email": "Invalid email format. Please enter a valid email address.",
        "ask_password": "Please enter your password.",
        "invalid_credentials": "The email or password is incorrect.",
        "not_registered": "No account was found for these credentials. Please create your profile on the website first.",
        "already_linked": "This email or profile is already linked to another Telegram account.",
        "api_error": "Service is temporarily unavailable. Please try again in a moment.",
        "profile_found": (
            "You have logged in successfully!\n"
            "We found your existing profile.\n\n"
            "Name: {name}\nAge: {age}\nState: {state}\nOccupation: {occupation}\n\n"
            "Would you like to find government schemes based on your profile?"
        ),
        "schemes_header": "Hello! Based on your registered profile, these schemes may be relevant to you (eligibility is subject to official verification):",
        "help_text": (
            "Commands:\n"
            "/start - Log in with email & password\n"
            "/menu - Main menu\n"
            "/language - Switch English / हिंदी\n"
            "/help - Show help"
        ),
    },
    "hi": {
        "welcome": (
            "सरकारी योजना नेविगेटर में आपका स्वागत है।\n"
            "अपनी प्रोफ़ाइल के अनुसार योजनाएं खोजने के लिए रजिस्टर्ड ईमेल और पासवर्ड से लॉगिन करें।"
        ),
        "ask_email": "कृपया अपना रजिस्टर्ड ईमेल पता दर्ज करें।",
        "invalid_email": "अमान्य ईमेल पता। कृपया सही ईमेल दर्ज करें।",
        "ask_password": "कृपया अपना पासवर्ड दर्ज करें।",
        "invalid_credentials": "ईमेल या पासवर्ड गलत है।",
        "not_registered": "इन विवरणों के लिए कोई खाता नहीं मिला। कृपया पहले वेबसाइट पर प्रोफ़ाइल बनाएं।",
        "already_linked": "यह ईमेल या प्रोफ़ाइल पहले से किसी अन्य टेलीग्राम खाते से जुड़ा हुआ है।",
        "api_error": "सेवा अस्थायी रूप से उपलब्ध नहीं है। कृपया पुनः प्रयास करें।",
        "profile_found": (
            "आप सफलतापूर्वक लॉगिन हो गए हैं।\n"
            "आपकी वेबसाइट प्रोफ़ाइल मिल गई है:\n\n"
            "नाम: {name}\nउम्र: {age}\nराज्य: {state}\nव्यवसाय: {occupation}\n\n"
            "क्या आप अपनी प्रोफ़ाइल के आधार पर उपयुक्त सरकारी योजनाएं देखना चाहेंगे?"
        ),
        "schemes_header": "आपकी प्रोफ़ाइल के आधार पर ये योजनाएं आपके लिए प्रासंगिक हो सकती हैं (अंतिम पात्रता आधिकारिक सत्यापन पर निर्भर है):",
        "help_text": (
            "कमांड्स:\n"
            "/start - ईमेल और पासवर्ड से लॉगिन करें\n"
            "/menu - मुख्य मेनू\n"
            "/language - भाषा बदलें (English / हिंदी)\n"
            "/help - सहायता"
        ),
    },
}


def t(lang: str, key: str) -> str:
    return MESSAGES.get(lang, MESSAGES["en"]).get(key, MESSAGES["en"][key])