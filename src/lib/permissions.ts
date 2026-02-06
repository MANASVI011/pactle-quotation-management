import { Role } from '../types';

export const permissions = {
  canEdit: (role: Role) => role === 'manager',
  canApprove: (role: Role) => role === 'manager',
  canReject: (role: Role) => role === 'manager',
  canComment: (role: Role) => role === 'manager' || role === 'sales_rep',
  // Per PDF spec: only managers can reply; sales reps can comment only.
  canReply: (role: Role) => role === 'manager',
  canViewComments: (role: Role) => true,
  canView: (role: Role) => true,
};

export function getRoleColor(role: Role): string {
  switch (role) {
    case 'manager':
      return 'bg-blue-500/20 text-blue-200 border-blue-500/50';
    case 'sales_rep':
      return 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50';
    case 'viewer':
      return 'bg-zinc-500/20 text-zinc-300 border-zinc-500/50';
    default:
      return 'bg-zinc-500/20 text-zinc-300 border-zinc-500/50';
  }
}

export function getRoleLabel(role: Role): string {
  switch (role) {
    case 'manager':
      return 'Manager';
    case 'sales_rep':
      return 'Sales Rep';
    case 'viewer':
      return 'Viewer';
    default:
      return role;
  }
}

export function getStatusColor(
  status: 'Pending' | 'Approved' | 'Rejected'
): string {
  switch (status) {
    case 'Pending':
      return 'bg-amber-500/20 text-amber-200 border-amber-500/50';
    case 'Approved':
      return 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50';
    case 'Rejected':
      return 'bg-red-500/20 text-red-200 border-red-500/50';
    default:
      return 'bg-zinc-500/20 text-zinc-300 border-zinc-500/50';
  }
}
