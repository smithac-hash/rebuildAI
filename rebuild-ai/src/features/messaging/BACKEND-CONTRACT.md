# Messaging API contract

All endpoints require `Authorization: Bearer <JWT>`.

- `POST /api/messaging/conversations` — buyer creates or retrieves a conversation using a real marketplace `listingId`.
- `GET /api/messaging/conversations` — list conversations for the authenticated participant.
- `GET /api/messaging/conversations/:id/messages` — participant-only message history.
- `POST /api/messaging/conversations/:id/messages` — persist and broadcast a message.
- `GET /api/messaging/inspections` — list buyer or seller inspection appointments.
- `POST /api/messaging/inspections` — buyer requests one or more preferred date/time slots.
- `PATCH /api/messaging/inspections/:id/respond` — seller accepts, declines or proposes an alternative.
- `PATCH /api/messaging/inspections/:id/confirm` — buyer accepts seller's alternative.
- `PATCH /api/messaging/inspections/:id/cancel` — either participant cancels an unconfirmed appointment.

Socket.IO requires a JWT in the handshake auth object. A socket may join only a conversation where its authenticated user ID is a participant.
