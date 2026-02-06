export type Role = 'manager' | 'sales_rep' | 'viewer';
export type Status = 'Pending' | 'Approved' | 'Rejected';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthToken {
  /**
   * Mock JWT-style subject identifier (user id)
   */
  sub: string;
  /**
   * Role encoded into the token for authorization checks
   */
  role: Role;
  /**
   * Expiry time as UNIX timestamp (seconds)
   */
  exp: number;
}

export interface Reply {
  id: string;
  commentId: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  content: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  quotationId: string;
  authorId: string;
  authorName: string;
  authorRole: Role;
  content: string;
  createdAt: string;
  replies: Reply[];
}

export interface Quotation {
  id: string;
  clientName: string;
  clientId: string;
  amount: number;
  status: Status;
  lastUpdated: string;
  createdAt: string;
  description?: string;
  skus?: string[];
  dueDate?: string;
}

export interface AuthState {
  user: User | null;
  token: AuthToken | null;
  isAuthenticated: boolean;
  login: (email: string, role: Role) => void;
  logout: () => void;
  switchRole: (role: Role) => void;
}
