import { Injectable } from '@angular/core';
import { gql } from 'apollo-angular';
import { of } from 'rxjs';

export type ApprovalModule = 'BULK_PAYMENT' | 'SALARY_ADVANCE';

export interface ApprovalLevel {
  level: number;
  approverIds: string[];
}

export interface Approver {
  id: string;
  fullName: string;
  role: string;
}

const FETCH_FLOW = gql`
  query FetchApprovalFlow($organizationId: ID!, $module: ApprovalModule!) {
    fetchApprovalFlow(organizationId: $organizationId, module: $module) {
      levels { level approverIds }
    }
    fetchEligibleApprovers(organizationId: $organizationId, module: $module) {
      id fullName role
    }
  }
`;

const COUNT_IMPACTED = gql`
  query CountImpactedRequests($organizationId: ID!, $module: ApprovalModule!, $approverIds: [ID!]!) {
    countPendingRequestsForApprovers(organizationId: $organizationId, module: $module, approverIds: $approverIds)
  }
`;

const SAVE_FLOW = gql`
  mutation SaveApprovalFlow($organizationId: ID!, $module: ApprovalModule!, $levels: [ApprovalLevelInput!]!) {
    saveApprovalFlow(organizationId: $organizationId, module: $module, levels: $levels) {
      levels { level approverIds }
    }
  }
`;

@Injectable({ providedIn: 'root' })
export class ApprovalFlowService {
  private levels: ApprovalLevel[] = [
    { level: 1, approverIds: ['1', '2'] },
    { level: 2, approverIds: ['3', '4'] },
    { level: 3, approverIds: ['3', '4'] },
  ];
  private approvers: Approver[] = [
    { id: '1', fullName: 'Khadija SARR', role: 'Manager RH' },
    { id: '2', fullName: 'Maïté SARR', role: 'Directrice financier' },
    { id: '3', fullName: 'Diarra Mbengue', role: 'RH' },
    { id: '4', fullName: 'Anta Diop', role: 'RH' },
  ];

  load(organizationId: string, module: ApprovalModule) {
    return of({ levels: this.levels, approvers: this.approvers });
  }

  countImpacted(organizationId: string, module: ApprovalModule, approverIds: string[]) {
    return of(2);
  }

  save(organizationId: string, module: ApprovalModule, levels: ApprovalLevel[]) {
    this.levels = levels.map((l) => ({ level: l.level, approverIds: [...l.approverIds] }));
    return of(true);
  }
}