export type RequestStatus = 'PENDING' | 'VALIDATED' | 'REJECTED';

export interface AdvanceApprovalState {
  status: RequestStatus;
  currentLevel: number;      
  totalLevels: number;       
  currentApproverIds: string[];
}

export function statusLabel(r: AdvanceApprovalState): string {
  if (r.status === 'VALIDATED') return 'Validée';
  if (r.status === 'REJECTED') return 'Rejetée';
  return `En attente (${r.currentLevel - 1} sur ${r.totalLevels} validé)`;
}

export function canDecide(r: AdvanceApprovalState, userId: string): boolean {
  return r.status === 'PENDING' && r.currentApproverIds.includes(userId);
}

export function canConfirmReject(reason: string | null | undefined): boolean {
  return !!reason?.trim();
}