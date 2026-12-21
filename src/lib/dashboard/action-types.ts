// State types shared between the dashboard Server Actions and the client
// forms that call them. Kept out of the "use server" file because that file
// may only export async functions.

export type RequestActionState =
  | { status: "idle" }
  | { status: "done" }
  | { status: "error"; message: string };

export type SaveBusinessState =
  | { status: "idle" }
  | {
      status: "saved";
      /** true: the voice agent was updated. */
      synced: boolean;
      /** Show a Retry button (the failure is temporary, e.g. ElevenLabs unreachable). */
      retryable?: boolean;
      message: string;
    }
  | { status: "error"; message: string };

export type SyncRetryState =
  | { status: "idle" }
  | { status: "ok"; message: string }
  | { status: "error"; message: string };

export type ForwardingState =
  | { status: "idle" }
  | { status: "saved"; message: string }
  | { status: "error"; message: string };

export type ForwardingTestState =
  | { status: "idle" }
  | { status: "placed"; message: string }
  | { status: "error"; message: string };

export type CreateBusinessState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | {
      status: "created";
      businessId: string;
      name: string;
      syncNotice: string | null;
      inviteNotice: string | null;
      inviteUrl: string | null;
    };

export type InviteOwnerState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "sent"; message: string; emailed: boolean; inviteUrl: string };

export type LeadStatusState =
  | { status: "idle" }
  | { status: "saved" }
  | { status: "error"; message: string };

export type OwnerPhoneState =
  | { status: "idle" }
  | { status: "saved"; message: string }
  | { status: "error"; message: string };

export type SignInLinkState =
  | { status: "idle" }
  | { status: "link"; message: string; emailed: boolean; url: string }
  | { status: "error"; message: string };
