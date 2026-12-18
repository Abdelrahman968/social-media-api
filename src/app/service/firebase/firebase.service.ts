import { logger } from "@/app/common/utils/logger.js";
import {
  FIREBASE_CLIENT_EMAIL,
  FIREBASE_PRIVATE_KEY,
  FIREBASE_PROJECT_ID,
  FIREBASE_SERVICE_ACCOUNT,
} from "@/config/env.config.js";
import {
  cert,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import {
  getMessaging,
  type Messaging,
  type MulticastMessage,
} from "firebase-admin/messaging";

export const FCM_MULTICAST_LIMIT = 500;

const INVALID_TOKEN_ERROR_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

export interface FirebaseConfig {
  projectId?: string | undefined;
  clientEmail?: string | undefined;
  privateKey?: string | undefined;
  serviceAccountJson?: string | undefined;
}

export interface ResolvedFirebaseServiceAccount {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export interface FirebaseAdminSdk {
  getApps: () => readonly App[];
  initializeApp: (options: {
    credential: ReturnType<typeof cert>;
    projectId?: string;
  }) => App;
  cert: (serviceAccount: ServiceAccount) => ReturnType<typeof cert>;
  getMessaging: (app?: App) => Messaging;
}

export interface FirebaseDeliveryResult {
  successCount: number;
  failureCount: number;
  invalidTokens: string[];
}

export interface PushMessage {
  tokens: string[];
  title: string;
  body: string;
  data: Record<string, string>;
}

const defaultAdminSdk: FirebaseAdminSdk = {
  getApps,
  initializeApp,
  cert,
  getMessaging,
};

const normalizePrivateKey = (value: string): string =>
  value.replace(/\\n/g, "\n");

const hasAnyConfigInput = (config: FirebaseConfig): boolean =>
  Boolean(
    config.serviceAccountJson?.trim() ||
      config.projectId?.trim() ||
      config.clientEmail?.trim() ||
      config.privateKey?.trim(),
  );

export const resolveFirebaseServiceAccount = (
  config: FirebaseConfig,
): ResolvedFirebaseServiceAccount | null => {
  const rawServiceAccount = config.serviceAccountJson?.trim();

  if (rawServiceAccount) {
    try {
      const parsed = JSON.parse(rawServiceAccount) as Record<string, unknown>;
      const projectId =
        typeof parsed.project_id === "string" ? parsed.project_id.trim() : "";
      const clientEmail =
        typeof parsed.client_email === "string"
          ? parsed.client_email.trim()
          : "";
      const privateKey =
        typeof parsed.private_key === "string"
          ? normalizePrivateKey(parsed.private_key)
          : "";

      if (!projectId || !clientEmail || !privateKey) {
        return null;
      }

      return {
        projectId,
        clientEmail,
        privateKey,
      };
    } catch {
      return null;
    }
  }

  const projectId = config.projectId?.trim();
  const clientEmail = config.clientEmail?.trim();
  const privateKey =
    config.privateKey && normalizePrivateKey(config.privateKey.trim());

  if (!projectId || !clientEmail || !privateKey) {
    return null;
  }

  return {
    projectId,
    clientEmail,
    privateKey,
  };
};

export const createFirebaseService = (
  config: FirebaseConfig,
  admin: FirebaseAdminSdk = defaultAdminSdk,
) => {
  let initializationAttempted = false;
  let messaging: Messaging | null = null;

  const initialize = (): Messaging | null => {
    if (initializationAttempted) {
      return messaging;
    }

    initializationAttempted = true;
    const serviceAccount = resolveFirebaseServiceAccount(config);

    if (!serviceAccount) {
      if (hasAnyConfigInput(config)) {
        logger.warn(
          "Firebase configuration is incomplete or invalid; push notifications are disabled",
        );
      } else {
        logger.info(
          "Firebase is not configured; push notifications are disabled",
        );
      }
      return null;
    }

    try {
      const existingApps = admin.getApps();
      const app =
        existingApps[0] ??
        admin.initializeApp({
          credential: admin.cert(serviceAccount),
          projectId: serviceAccount.projectId,
        });

      messaging = admin.getMessaging(app);
      logger.info("Firebase Admin initialized for push notifications");
    } catch (error) {
      logger.error(
        { err: error },
        "Failed to initialize Firebase Admin; push notifications are disabled",
      );
      messaging = null;
    }

    return messaging;
  };

  const sendMulticast = async (
    message: PushMessage,
  ): Promise<FirebaseDeliveryResult | null> => {
    const messagingClient = initialize();

    if (!messagingClient || message.tokens.length === 0) {
      return null;
    }

    const result: FirebaseDeliveryResult = {
      successCount: 0,
      failureCount: 0,
      invalidTokens: [],
    };

    for (
      let offset = 0;
      offset < message.tokens.length;
      offset += FCM_MULTICAST_LIMIT
    ) {
      const tokens = message.tokens.slice(offset, offset + FCM_MULTICAST_LIMIT);
      const payload: MulticastMessage = {
        tokens,
        notification: {
          title: message.title,
          body: message.body,
        },
        data: message.data,
      };

      try {
        const response = await messagingClient.sendEachForMulticast(payload);
        result.successCount += response.successCount;
        result.failureCount += response.failureCount;

        response.responses.forEach((entry, index) => {
          if (entry.success) {
            return;
          }

          const code = entry.error?.code;
          const token = tokens[index];

          if (code && INVALID_TOKEN_ERROR_CODES.has(code) && token) {
            result.invalidTokens.push(token);
          }
        });
      } catch (error) {
        result.failureCount += tokens.length;
        logger.error(
          { err: error, batchSize: tokens.length },
          "Failed to send an FCM multicast batch",
        );
      }
    }

    return result;
  };

  return {
    initialize,
    sendMulticast,
    isConfigured: () => resolveFirebaseServiceAccount(config) !== null,
  };
};

export const firebaseService = createFirebaseService({
  projectId: FIREBASE_PROJECT_ID,
  clientEmail: FIREBASE_CLIENT_EMAIL,
  privateKey: FIREBASE_PRIVATE_KEY,
  serviceAccountJson: FIREBASE_SERVICE_ACCOUNT,
});
