export function canReviewClinicalRecord(reviewerId: string, clientId: string) {
  return reviewerId.length > 0 && clientId.length > 0 && reviewerId !== clientId;
}
