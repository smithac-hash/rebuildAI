import React from "react";
import { MessagingWorkspace } from "../shared/MessagingWorkspace";
import { demoMessagingService } from "../shared/messagingService";

export function BuyerMessagesPage({ service = demoMessagingService }) {
  return <MessagingWorkspace role="buyer" service={service} />;
}
export default BuyerMessagesPage;
