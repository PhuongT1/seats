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
  INSPECTOR_ROWS: HTTP.OK,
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
  INSPECTOR_DISABLED: [HTTP.NOT_FOUND, "Database explorer unavailable."],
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
export const HTTP_LIMITS = { maxBodyBytes: 4096, timeoutMs: 15000 } as const;

// The status maps are the single source of truth for wire code names.
function codeNames<T extends object>(map: T) {
  return Object.freeze(
    Object.fromEntries(Object.keys(map).map((key) => [key, key])),
  ) as { readonly [K in keyof T]: K };
}
export const SUCCESS = codeNames(successStatus);
export const FAILURE = codeNames(failures);
export const METHOD = { GET: "GET", POST: "POST", DELETE: "DELETE" } as const;
export const CLIENT_ERROR = {
  NETWORK_ERROR: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT",
  INVALID_RESPONSE: "INVALID_RESPONSE",
} as const;
