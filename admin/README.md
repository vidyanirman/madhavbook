# Madhav Book Owner Admin — Firebase
Admin URL: https://vidyanirman.github.io/madhavbook/admin/

## Firebase
- Project: madhav-book-admin
- SDK: Firebase JS SDK 13.5.1
- Authentication: Email/Password
- Database: Cloud Firestore
- Authorization: single owner UID; no developer role and no public admin registration.

## Included in this phase
- Owner-only Firebase sign-in and session verification.
- Password reset email flow.
- Firestore CRUD screens for products, categories, portals, coupons and reviews.
- Orders list and status updates for orders already stored in Firestore.
- Security rules in ../firestore.rules.

## Required console action
Open Firebase Console → Firestore Database → Rules, replace the editor with the complete contents of ../firestore.rules, then Publish. Authentication Email/Password and the owner account should already exist.

## Important boundaries
Firebase web config is public app configuration, not a service-account credential. Never commit service-account JSON or private keys.
Firestore Rules are the database security boundary; browser-side UID checks are only an additional gate.
The customer storefront is intentionally unchanged in this phase. Product records are stored in Firestore but are not yet synced into the existing static storefront catalog. Existing WhatsApp orders are not automatically imported. Cloudinary image uploads and complete checkout-to-Firestore order capture are follow-up integration work.
