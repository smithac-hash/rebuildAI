# Messaging and inspections

The messaging workspace uses the authenticated API at `/api/messaging`.
It requires the signed-in user's JWT from `rebuild_token` and supports persisted conversations, messages, inspection requests, seller responses and buyer confirmation. Socket.IO authenticates the same JWT and only permits conversation participants to join a room.
