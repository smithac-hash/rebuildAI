import React from "react";
import { MessagingWorkspace } from "../shared/MessagingWorkspace";
import { demoMessagingService } from "../shared/messagingService";

export function SellerMessagesPage({ service = demoMessagingService }) {
  return <MessagingWorkspace role="seller" service={service} />;
}
export default SellerMessagesPage;
