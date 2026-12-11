# ReBuild AI — setup

## Requirements
- Node.js 20.19+ (Node 22 LTS recommended)
- MongoDB running locally or a MongoDB Atlas connection string
- A Gemini API key for AI image assessment (optional for login, listings and messaging)

## 1. Install packages
Open PowerShell in the `rebuild-ai` project folder:

```powershell
npm install
```

## 2. Configure environment
Copy `.env.example` to `.env` in the project root. Fill in:
- `MONGODB_URI`: `mongodb://127.0.0.1:27017/rebuildai` for local MongoDB, or your Atlas URI.
- `JWT_SECRET`: a private random string at least 32 characters long.
- `GEMINI_API_KEY`: your Gemini API key (optional; needed only for AI assessment).

Never upload `.env` to GitHub or share its contents. Rotate any key that has already been exposed.

## 3. Start the backend
In terminal 1, from the project root:

```powershell
npm run server
```

Wait for `MongoDB connected successfully` and `ReBuild AI API running at http://localhost:5000`.

## 4. Start the frontend
In terminal 2, from the same project root:

```powershell
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## 5. Create two accounts to test
1. Register one account as **Seller** and publish a listing.
2. Sign out and register another account as **Buyer**.
3. Open Marketplace and use **Message seller**. Messages persist in MongoDB and update live through Socket.IO.
4. In the conversation, request an inspection. The buyer can provide a preferred date/time; the seller can accept or propose another time. A proposed time is confirmed by the buyer.
5. Orders/enquiries are persisted and seller responses update their status.

## Implemented API
- `/api/auth`: registration, login, current account
- `/api/listings`: public marketplace and seller-owned listing management
- `/api/messaging`: participant-only conversations, messages and inspections
- `/api/orders`: buyer enquiries and seller order responses
- `/api/assess`: seller-authenticated Gemini image assessment, saved to MongoDB with an owner-bound assessment ID. Only an unused Good/Fair assessment can be used to publish a listing.

All protected routes require a JWT bearer token. Passwords are hashed. Socket.IO authenticates the same JWT and checks conversation membership before joining a room. Demo-role headers and demo identities are not used.

## Notes
- Existing sample/demo marketplace data is intentionally not seeded. Register seller accounts and create real listings.
- Buyer and seller accounts are separate; the role is fixed at registration and cannot be changed by a workspace toggle.
- Inspection appointments are only confirmed when the seller accepts a buyer-preferred slot or the buyer accepts the seller's proposed alternative.
- AI assessment is preliminary visual guidance, not a structural safety certificate. Physical inspection is recommended. Sellers can download each report as a PDF; only Good/Fair reports unlock the listing form for title, description, quantity, price and location. The server verifies the assessment belongs to the signed-in seller and has not already been used.


## Seller KYC verification

Seller registration uses Gemini-assisted document screening before a seller account is created. Buyer registration remains unchanged.

1. Seller enters their full name, email, password and location.
2. **Business / trading name is optional.** Independent house owners and individual sellers can leave it blank.
3. Seller selects a business type: Individual / Sole proprietor, Partnership, LLP, Private Limited Company or Other.
4. All sellers upload identity proof (PDF/JPG/PNG, up to 5 MB).
5. An optional GST verification checkbox is displayed only for Partnership, LLP and Private Limited Company. If selected, a GST registration certificate must also be uploaded. Individual / Sole proprietor and Other types are not asked for GST proof.
6. Gemini screens the supplied documents. A seller account is created only if the required document checks pass; otherwise the application is rejected or the seller is asked to resubmit clearer documents.

GST screening checks the visible document type, readability and (when a business/trading name is supplied) visible name consistency. If no business name is supplied, the system does not require one. The application does not retain uploaded documents after screening.

Existing seller accounts created before this feature have `kycVerified: false` and will be blocked from seller login/features until they complete a fresh KYC application and pass screening. Review existing seller records before deploying this change to a live database.

## Automatic AI seller document screening

Seller sign-up now submits the identity and business documents to the backend for Gemini visual screening. A seller account is created only when the model returns a strict PASS and the backend checks readability, name matches, no visible tampering/duplicate warning, and a confidence score of at least 0.90. REVIEW/FAIL outcomes do not create an account; the seller is asked to submit clearer/matching documents.

Required backend environment variables:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/rebuildai
JWT_SECRET=your_long_random_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
PORT=5000
```

KYC files are processed in memory and are not saved to disk or retained by this application. Uploads are limited to PDF/JPG/PNG, 5 MB each, and checked against their file signatures.

**Important limitation:** this is AI-assisted visual document screening, not official KYC. Gemini cannot query or authenticate PAN, GST, Aadhaar/UIDAI, DigiLocker or government databases in this setup. A visually convincing forged document may pass, and a genuine document may be rejected. For production identity verification, integrate an authorised KYC provider or official verification API with consent, legal review, privacy controls and audit logging. Do not describe the AI result as government-verified identity.
