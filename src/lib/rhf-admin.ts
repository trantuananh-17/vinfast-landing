import { scrollToFirstAdminFieldError } from "@/lib/admin-form-field-errors";

export function rhfScrollToFirstError() {
  queueMicrotask(() => scrollToFirstAdminFieldError());
}

export const rhfAdminSubmitOptions = {
  onInvalid: rhfScrollToFirstError,
} as const;