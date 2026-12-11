
import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

let socket;

function headers(role) {
  return {
    "Content-Type": "application/json",
    "x-demo-role": role,
  };
}

async function request(path, role, options = {}) {
  const response = await fetch(`${API_URL}/api/messaging${path}`, {
    ...options,
    headers: {
      ...headers(role),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || "Messaging request failed.");
  }

  return data;
}

function getSocket(role) {
  if (!socket || !socket.connected || socket.auth?.role !== role) {
    socket?.disconnect();

    socket = io(API_URL, {
      auth: { role },
    });
  }

  return socket;
}

export const demoMessagingService = {
  async listConversations(role) {
    return request("/conversations", role);
  },

  async listMessages(conversationId, role = "buyer") {
    return request(
      `/conversations/${conversationId}/messages`,
      role
    );
  },

  async sendMessage(conversationId, payload) {
    return request(
      `/conversations/${conversationId}/messages`,
      payload.senderRole,
      {
        method: "POST",
        body: JSON.stringify({ text: payload.text }),
      }
    );
  },

  async listInspections(role) {
    return request("/inspections", role);
  },

  async createInspection(payload) {
    return request("/inspections", "buyer", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async respondToInspection(inspectionId, payload) {
    return request(`/inspections/${inspectionId}/respond`, "seller", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  async confirmInspection(inspectionId) {
    return request(`/inspections/${inspectionId}/confirm`, "buyer", {
      method: "PATCH",
      body: JSON.stringify({}),
    });
  },

  async cancelInspection(inspectionId, role = "buyer") {
    return request(`/inspections/${inspectionId}/cancel`, role, {
      method: "PATCH",
      body: JSON.stringify({}),
    });
  },

  connectToConversation(conversationId, role, onMessage, onInspection) {
    const client = getSocket(role);

    const join = () => client.emit("conversation:join", conversationId);

    client.on("connect", join);
    if (client.connected) join();

    client.on("message:new", onMessage);
    client.on("inspection:updated", onInspection);

    return () => {
      client.off("connect", join);
      client.off("message:new", onMessage);
      client.off("inspection:updated", onInspection);
    };
  },
};
