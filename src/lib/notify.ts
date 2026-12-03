"use client";

import { toast } from "sonner";

/**
 * Error feedback for the whole app.
 *
 * Errors use the same toast surface and motion as the rest of RAMSport, but
 * never carry an action button: an error reports what went wrong, it does not
 * offer to undo a completed change. The title is the message itself so the
 * user reads it immediately; the optional description adds the next step.
 */
export function notifyError(message: string, description?: string) {
  toast.error(message, {
    description,
    duration: 5200,
  });
}
