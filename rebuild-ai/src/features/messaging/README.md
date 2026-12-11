# ReBuild Connect — Buyer + Seller Messaging UI

This is a drop-in React feature folder for the existing Vite/React app.

## Included
- Buyer and seller messaging pages
- Shared conversation list and chat workspace
- Listing-linked sample conversations
- Buyer inspection request form
- Seller accept / decline / propose-new-time actions
- Buyer confirmation of a proposed inspection time
- Inspection status panel
- Demo persistence using browser localStorage
- CSS isolated under `.rb-connect-*` classes

## Important limitation
The included adapter is **demo/localStorage only**. It lets you test the UI in one browser, but it does not synchronize between two laptops or users. Real cross-device messaging requires your team's authenticated backend, MongoDB persistence, and Socket.IO (or another real-time transport). Do not treat demo messages or sample appointment records as real transactions.

## Add to the project
Copy the `messaging` folder into:

`rebuild-ai/src/features/messaging/`

No existing dashboard files are overwritten.

## Use the pages
Import the relevant page into your existing router or dashboard content switch:

```jsx
import {
  BuyerMessagesPage,
  SellerMessagesPage,
} from "./features/messaging";
```

Render the buyer page for a buyer account:

```jsx
<BuyerMessagesPage />
```

Render the seller page for a seller account:

```jsx
<SellerMessagesPage />
```

If your project does not use React Router, render the component from the existing buyer/seller dashboard conditional. Add a sidebar link labelled **Messages** that sets the active page to the corresponding messaging component. Do not replace your existing `App.jsx` or dashboard layout.

## Demo behavior
- Both pages use the same localStorage demo dataset in the same browser profile.
- The buyer can request an inspection.
- The seller can accept, decline, or propose a new date/time.
- The buyer can confirm a proposed time.
- Reloading the page preserves demo data in that browser.
- Separate laptops do not share this data.

## Before production integration
Your backend developer should implement the endpoints and authorization described in `BACKEND-CONTRACT.md`. Then replace `shared/messagingService.js` with a server-backed adapter (or add one) and pass it to the pages using the `service` prop. The UI expects these methods:

```js
service.listConversations(role)
service.listMessages(conversationId)
service.sendMessage(conversationId, payload)
service.listInspections(role)
service.createInspection(payload)
service.respondToInspection(inspectionId, payload)
service.confirmInspection(inspectionId)
service.cancelInspection(inspectionId)
```

Each method may return a Promise. `sendMessage` accepts `{ text, senderRole }`.
`createInspection` accepts `{ conversationId, listingId, buyerId, sellerId, date, time, visitors, note }`.
`respondToInspection` accepts `{ action: "accept" | "decline" | "propose", date?, time?, note? }`.

## Styling
The CSS is intentionally scoped. Import it once in your app if your bundler does not automatically include CSS imports:

```jsx
import "./shared/messaging.css";
```

The page components already import the stylesheet.
