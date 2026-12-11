# ReBuild Connect — backend integration contract

This is an agreed interface proposal, not a claim that these endpoints already exist.

## Data ownership
Every conversation must be linked to exactly one listing, one buyer, and one seller.
The server must derive the authenticated user from the session/token; never trust a client-supplied role or user ID for authorization.

## Suggested MongoDB documents

### conversations
```js
{
  _id,
  listingId,
  listingTitle,
  buyerId,
  sellerId,
  participants: [buyerId, sellerId],
  lastMessageText,
  lastMessageAt,
  createdAt,
  updatedAt
}
```

Create-or-get should be idempotent for the same `{ listingId, buyerId, sellerId }`.

### messages
```js
{
  _id,
  conversationId,
  senderId,
  text,
  attachmentUrl, // optional; upload through an authorized upload service
  readAt,         // optional
  createdAt
}
```

### inspections
```js
{
  _id,
  conversationId,
  listingId,
  buyerId,
  sellerId,
  requestedDate,
  requestedTime,
  confirmedDate,
  confirmedTime,
  visitors,
  note,
  status, // pending | accepted | declined | proposed | confirmed | cancelled | completed
  sellerNote,
  createdAt,
  updatedAt
}
```

## Suggested REST endpoints
- `POST /api/conversations` — create or retrieve conversation for a listing
- `GET /api/conversations` — list conversations for authenticated user
- `GET /api/conversations/:id/messages` — retrieve authorized chat history
- `POST /api/conversations/:id/messages` — send a message
- `PATCH /api/messages/:id/read` — mark message read
- `GET /api/inspections` — list inspection requests for authenticated user
- `POST /api/inspections` — buyer requests an inspection
- `PATCH /api/inspections/:id/respond` — seller accepts, declines, or proposes a new time
- `PATCH /api/inspections/:id/confirm` — buyer confirms a proposed time
- `PATCH /api/inspections/:id/cancel` — authorized participant cancels
- `PATCH /api/inspections/:id/complete` — seller/authorized workflow marks completed

## Socket.IO events
Use authenticated rooms; authorize room membership on the server.
- `conversation:join` `{ conversationId }`
- `message:new` `{ message }`
- `message:read` `{ messageId, readAt }`
- `inspection:updated` `{ inspection }`

## Required safeguards
- Only conversation participants can read/send messages.
- Seller must own the listing referenced by the conversation.
- Buyer must be the buyer associated with the conversation.
- Validate dates, time zones, visitor counts, attachment types and sizes.
- Prevent or flag overlapping seller inspection appointments.
- Rate-limit message sending and validate/sanitize text.
- Do not expose private phone numbers or addresses unless the product policy allows it.
- Store timestamps in UTC; display them in the user's local time zone.
- Do not describe a buyer checklist as a safety or structural certification.
