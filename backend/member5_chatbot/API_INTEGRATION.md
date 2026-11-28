# API Contracts Required by Member 5

The Flask app on `main` implements both routes below. `user_id` is the integer `users.user_id`. Login also returns `token` and `role` for the website; the bot reads `success` and `user`. Send `Authorization: Bearer <JANSARTHI_SERVICE_TOKEN>` on the profile and eligibility calls. The bot still requires an `https://` base URL unless mock mode is on.

## 1. Member 1 (Website Profile Backend)
- **Endpoint:** `POST {WEBSITE_API_BASE_URL}/api/auth/login`
- **Headers:** `Authorization: Bearer <WEBSITE_API_SECRET>`
- **Request:** `{"email": "ramesh@example.gov.in", "password": "<password>"}`
- **Responses:**
  - `200 OK`: `{"success": true, "user": {"user_id": "USER123", "name": "...", "age": 34, "state": "...", "district": "...", "occupation": "...", "annual_income": 150000}}`
  - `401 Unauthorized`: Email or password is invalid
  - `404 Not Found`: Account not found on website

## 2. Member 4 (Eligibility Matching Engine)
- **Endpoint:** `POST {ELIGIBILITY_API_BASE_URL}/api/eligibility/match`
- **Headers:** `Authorization: Bearer <ELIGIBILITY_API_TOKEN>`
- **Request:** `{"user_id": "USER123"}`
- **Response (`200 OK`):**
  `{"schemes": [{"scheme_id": "PM_KISAN", "name": "PM-KISAN", "status": "Potentially Eligible", "benefits": "...", "documents": ["..."], "steps": ["..."], "official_url": "https://..."}]}`
