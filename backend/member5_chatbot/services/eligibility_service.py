import logging
from typing import Dict, List
import httpx
from config import allows_remote_url, settings

logger = logging.getLogger("member5.eligibility_api")


class EligibilityAPIError(Exception):
    pass


_MOCK_SCHEMES: List[Dict] = [
    {
        "scheme_id": "PM_KISAN",
        "name": "PM-KISAN",
        "name_hi": "पीएम-किसान सम्मान निधि",
        "status": "Potentially Eligible",
        "benefits": "₹6,000 per year in three equal installments directly into bank account.",
        "benefits_hi": "बैंक खाते में तीन समान किस्तों में ₹6,000 प्रति वर्ष।",
        "eligibility_details": "Small and marginal landholding farmer families.",
        "documents": ["Identity Proof", "Land Ownership Record", "Bank Passbook", "Mobile Number"],
        "steps": [
            "Visit the official PM-KISAN portal and select 'New Farmer Registration'.",
            "Enter your identity details and verify them against official records.",
            "Fill in landholding details (Khasra/Khatauni) and bank account info.",
            "Submit the form and note your registration reference number.",
        ],
        "official_url": "https://pmkisan.gov.in/",
    },
    {
        "scheme_id": "PM_JAY",
        "name": "Ayushman Bharat PM-JAY",
        "name_hi": "आयुष्मान भारत पीएम-जेएवाई",
        "status": "Potentially Eligible",
        "benefits": "Health cover of ₹5 lakh per family per year for secondary and tertiary hospitalization.",
        "benefits_hi": "प्रति परिवार प्रति वर्ष ₹5 लाख तक का निःशुल्क स्वास्थ्य बीमा कवर।",
        "eligibility_details": "Low-income families listed under SECC / state socio-economic criteria.",
        "documents": ["Identity Proof", "Ration Card / Family ID", "Registered Mobile Number"],
        "steps": [
            "Visit the official Beneficiary Portal (beneficiary.nha.gov.in).",
            "Log in to the official portal with your registered account.",
            "Search your family record by State, District, and Family ID.",
            "Complete e-KYC and download your Ayushman Card.",
        ],
        "official_url": "https://beneficiary.nha.gov.in/",
    },
]


class EligibilityService:
    async def get_eligible_schemes(self, website_user_id: str) -> List[Dict]:
        if settings.USE_MOCK_ELIGIBILITY_API:
            return _MOCK_SCHEMES

        if not allows_remote_url(settings.ELIGIBILITY_API_BASE_URL):
            raise EligibilityAPIError("ELIGIBILITY_API_BASE_URL must be HTTPS, or HTTP on localhost")

        headers = {"Authorization": f"Bearer {settings.ELIGIBILITY_API_TOKEN}"}
        try:
            async with httpx.AsyncClient(timeout=12.0) as client:
                resp = await client.post(
                    f"{settings.ELIGIBILITY_API_BASE_URL.rstrip('/')}/api/eligibility/match",
                    json={"user_id": website_user_id},
                    headers=headers,
                )
                resp.raise_for_status()
                return resp.json().get("schemes", [])
        except Exception as exc:
            logger.error("Eligibility engine failure: %s", type(exc).__name__)
            raise EligibilityAPIError("Eligibility engine unavailable") from exc