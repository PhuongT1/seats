import { failures, type FailureCode } from "@/constants/http";
export class AppError extends Error {
  readonly status: number;
  constructor(readonly code: FailureCode) {
    const [status, message] = failures[code];
    super(message);
    this.status = status;
  }
}
