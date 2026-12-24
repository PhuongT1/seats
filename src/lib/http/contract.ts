export const HTTP = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_LARGE: 413,
  UNSUPPORTED_MEDIA: 415,
  INTERNAL_ERROR: 500,
} as const;

export const successStatus = {
  EVENTS_LISTED: HTTP.OK,
  EVENT_FOUND: HTTP.OK,
  EVENT_CREATED: HTTP.CREATED,
  REGISTRATION_CREATED: HTTP.CREATED,
  REGISTRATION_CANCELED: HTTP.OK,
} as const;

export const failures = {
  INVALID_INPUT: [HTTP.BAD_REQUEST, "Check the submitted fields."],
  INVALID_JSON: [HTTP.BAD_REQUEST, "Expected a valid JSON body."],
  ORIGIN_REJECTED: [HTTP.FORBIDDEN, "Cross-site request rejected."],
  EVENT_NOT_FOUND: [HTTP.NOT_FOUND, "Event not found."],
  REGISTRATION_NOT_FOUND: [
    HTTP.NOT_FOUND,
    "Registration unavailable in this browser.",
  ],
  REGISTRATION_CLOSED: [HTTP.CONFLICT, "Registration has closed."],
  EMAIL_REGISTERED: [
    HTTP.CONFLICT,
    "This email is already registered for this event.",
  ],
  BODY_TOO_LARGE: [HTTP.TOO_LARGE, "Request too large."],
  JSON_REQUIRED: [HTTP.UNSUPPORTED_MEDIA, "Expected JSON."],
  INTERNAL_ERROR: [
    HTTP.INTERNAL_ERROR,
    "Unable to complete request. Try again.",
  ],
} as const;

export type SuccessCode = keyof typeof successStatus;
export type FailureCode = keyof typeof failures;
export type ApiSuccess<T> = { success: true; code: SuccessCode; data: T };
export type ApiFailure = {
  success: false;
  code: FailureCode;
  message: string;
  fields?: Record<string, string>;
};
export const MAX_BODY_BYTES = 4096;
export const API_TIMEOUT_MS = 15000;
