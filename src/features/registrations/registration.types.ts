export type SignupResult = { registrationId: number; position: number };
export type CancellationResult = {
  promoted: { id: number; name: string } | null;
};
