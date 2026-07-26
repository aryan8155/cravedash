# Security Specification for CraveDash

## Data Invariants
- An Order cannot exist without a valid userId matching the authenticated user.
- Restaurants and Menu items are read-only for public users.
- Users can only read and write their own profile and orders.

## The Dirty Dozen Payloads (Targeting Firestore Rules)

1. **Identity Spoofing (Order)**: Attempting to create an order with a `userId` that is not mine.
2. **Identity Spoofing (User Profile)**: Attempting to update another user's profile by changing the document ID.
3. **State Shortcutting (Order)**: Attempting to update an order's status to 'delivered' directly from 'pending'.
4. **Resource Poisoning (Restaurant ID)**: Using an extremely long string for a restaurant ID.
5. **Unauthorized Write (Restaurant)**: Non-admin user trying to create a new restaurant.
6. **Unauthorized Delete (Menu)**: Non-admin user trying to delete a menu item.
7. **PII Leak (User)**: Trying to read another user's email via a collection query.
8. **Malicious Payload (Order)**: Sending an order with a negative total.
9. **Shadow Field Injection**: Adding a `isAdmin: true` field to a user profile update.
10. **Bypassing App Logic**: Trying to update `createdAt` timestamp on an order.
11. **Massive Array Attack**: Sending an order with 10,000 items in the `items` array.
12. **orphaned Record**: Creating an order for a non-existent restaurant.

## Test Cases
- See `firestore.rules.test.ts` (conceptual).
