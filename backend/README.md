# Madhav Book Dipo AI backend

This is a separate Node.js API for the Madhav AI storefront assistant. It does not change the existing static storefront or Firebase admin app.

## Render setup

- Create a new **Web Service** from the `vidyanirman/madhavbook` GitHub repository.
- Root Directory: `backend`
- Runtime: `Node`
- Build Command: `npm install`
- Start Command: `npm start`

Add these Environment Variables in Render:

- `GROQ_API_KEY`: your newly generated private Groq API key
- `GROQ_MODEL`: `llama-3.3-70b-versatile` (change if this model is unavailable in your Groq account)
- `FIREBASE_PROJECT_ID`: `madhav-book-admin`
- `ALLOWED_ORIGINS`: `https://madhavbookdipo.site,https://www.madhavbookdipo.site,https://vidyanirman.github.io`

The API reads only the public-read catalogue collections `products`, `books`, `pens`, and `playingItems` using Firestore's REST API. It does not use a service-account key and does not read orders or customer records. Existing Firestore rules must continue to permit public catalogue reads.

## Endpoints

- `GET /` and `GET /health`: health checks
- `POST /api/chat`: JSON body `{"message":"Do you have blue gel pens?"}`

The Groq secret stays in Render Environment Variables and must never be added to browser JavaScript or committed to GitHub.
