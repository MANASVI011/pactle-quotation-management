import { Quotation, Comment, User } from '../types';

export const mockQuotations: Quotation[] = [
  {
    id: 'QT-001',
    clientName: 'Acme Corporation',
    clientId: 'CLIENT-001',
    amount: 45000,
    status: 'Pending',
    lastUpdated: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Industrial equipment quote',
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'QT-002',
    clientName: 'TechStart Inc',
    clientId: 'CLIENT-002',
    amount: 28500,
    status: 'Approved',
    lastUpdated: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Software licensing and support',
  },
  {
    id: 'QT-003',
    clientName: 'Global Logistics',
    clientId: 'CLIENT-003',
    amount: 62000,
    status: 'Rejected',
    lastUpdated: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Warehouse equipment',
  },
  {
    id: 'QT-004',
    clientName: 'BuildRight Partners',
    clientId: 'CLIENT-004',
    amount: 35750,
    status: 'Pending',
    lastUpdated: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Construction materials',
  },
  {
    id: 'QT-005',
    clientName: 'Health Solutions LLC',
    clientId: 'CLIENT-005',
    amount: 91200,
    status: 'Approved',
    lastUpdated: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
    description: 'Medical equipment and services',
  },
];

export const mockComments: Comment[] = [
  {
    id: 'CM-001',
    quotationId: 'QT-001',
    authorId: 'USER-001',
    authorName: 'John Manager',
    authorRole: 'manager',
    content: 'Please review the pricing on the secondary equipment items.',
    createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
    replies: [
      {
        id: 'RP-001',
        commentId: 'CM-001',
        authorId: 'USER-002',
        authorName: 'Sarah Sales',
        authorRole: 'sales_rep',
        content: 'I have reached out to the vendor for updated pricing.',
        createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
    ],
  },
];

export const mockUser: User = {
  id: 'USER-001',
  email: 'manager@pactle.com',
  name: 'Manager',
  role: 'manager',
};
