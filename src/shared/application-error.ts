import { Data } from "effect";

export type ApplicationErrorCode =
  | "VALIDATION"
  | "NOT_FOUND"
  | "UPLOAD_FAILED"
  | "INTERNAL";

export class ApplicationError extends Data.TaggedError("ApplicationError")<{
  code: ApplicationErrorCode;
  message: string;
}> {}
