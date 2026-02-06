import { Comment, Quotation, Reply, Status } from '../types';
import { mockComments, mockQuotations } from '../lib/mockData';

// ----------------------------
// Quotations (Mock API layer)
// ----------------------------

export interface QuotationsState {
  quotations: Quotation[];
  isLoading: boolean;
  error: string | null;
}

let state: QuotationsState = {
  quotations: mockQuotations,
  isLoading: false,
  error: null,
};

const listeners: Set<() => void> = new Set();

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  listeners.forEach((listener) => listener());
}

export function getState() {
  return { ...state };
}

// ----------------------------
// Comments (Mock API layer)
// ----------------------------

export interface CommentsState {
  commentsById: Record<string, Comment>;
  repliesById: Record<string, Reply>;
  commentsByQuotationId: Record<string, string[]>;
  isLoading: boolean;
  error: string | null;
}

let commentsState: CommentsState = (() => {
  const commentsById: Record<string, Comment> = {};
  const repliesById: Record<string, Reply> = {};
  const commentsByQuotationId: Record<string, string[]> = {};

  for (const comment of mockComments) {
    commentsById[comment.id] = {
      ...comment,
      // we will reconstruct replies from repliesById
      replies: [],
    };
    if (!commentsByQuotationId[comment.quotationId]) {
      commentsByQuotationId[comment.quotationId] = [];
    }
    commentsByQuotationId[comment.quotationId].push(comment.id);

    for (const reply of comment.replies) {
      repliesById[reply.id] = reply;
    }
  }

  return {
    commentsById,
    repliesById,
    commentsByQuotationId,
    isLoading: false,
    error: null,
  };
})();

const commentListeners: Set<() => void> = new Set();

export function subscribeComments(listener: () => void) {
  commentListeners.add(listener);
  return () => commentListeners.delete(listener);
}

function notifyComments() {
  commentListeners.forEach((listener) => listener());
}

export function getCommentsState(): CommentsState {
  return {
    ...commentsState,
    commentsById: { ...commentsState.commentsById },
    repliesById: { ...commentsState.repliesById },
    commentsByQuotationId: { ...commentsState.commentsByQuotationId },
  };
}

// Simulate API delay (used by both quotations and comments)
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// GET /quotations
export async function fetchQuotations() {
  state.isLoading = true;
  state.error = null;
  notify();

  try {
    await delay(800);
    state.quotations = mockQuotations;
  } catch (error) {
    state.error = 'Failed to fetch quotations';
  } finally {
    state.isLoading = false;
    notify();
  }
}

// PATCH /quotations/:id (status)
export async function updateQuotationStatus(id: string, status: Status) {
  const index = state.quotations.findIndex((q) => q.id === id);
  if (index !== -1) {
    const oldQuotation = { ...state.quotations[index] };

    // Optimistic update
    state.quotations[index] = {
      ...state.quotations[index],
      status,
      lastUpdated: new Date().toISOString(),
    };
    notify();

    // Simulate API call
    try {
      await delay(1000);
    } catch (error) {
      // Rollback on error
      state.quotations[index] = oldQuotation;
      state.error = 'Failed to update quotation';
      notify();
      throw error;
    }
  }
}

// PATCH /quotations/:id (fields)
export async function updateQuotation(id: string, updates: Partial<Quotation>) {
  const index = state.quotations.findIndex((q) => q.id === id);
  if (index !== -1) {
    const oldQuotation = { ...state.quotations[index] };

    // Optimistic update
    state.quotations[index] = {
      ...state.quotations[index],
      ...updates,
      lastUpdated: new Date().toISOString(),
    };
    notify();

    // Simulate API call
    try {
      await delay(1000);
    } catch (error) {
      // Rollback on error
      state.quotations[index] = oldQuotation;
      state.error = 'Failed to update quotation';
      notify();
      throw error;
    }
  }
}

// GET /quotations/:id
export function getQuotationById(id: string) {
  return state.quotations.find((q) => q.id === id);
}

// Helper used by older code paths – kept for completeness
export function searchQuotations(query: string, status?: Status) {
  const filtered = state.quotations.filter((q) => {
    const matchesSearch =
      query === '' ||
      q.clientName.toLowerCase().includes(query.toLowerCase()) ||
      q.id.toLowerCase().includes(query.toLowerCase());

    const matchesStatus = !status || q.status === status;

    return matchesSearch && matchesStatus;
  });

  return filtered;
}

// GET /quotations/:id/comments
export async function fetchCommentsForQuotation(quotationId: string) {
  commentsState.isLoading = true;
  commentsState.error = null;
  notifyComments();

  try {
    await delay(800);
    // no-op for now since comments are already in memory
  } catch (error) {
    commentsState.error = 'Failed to load comments';
  } finally {
    commentsState.isLoading = false;
    notifyComments();
  }
}

// Helper to materialize comments + replies for a quotation from normalized state
export function getCommentsForQuotation(quotationId: string): Comment[] {
  const ids = commentsState.commentsByQuotationId[quotationId] ?? [];
  return ids.map((id) => {
    const base = commentsState.commentsById[id];
    const replies = Object.values(commentsState.repliesById).filter(
      (reply) => reply.commentId === id,
    );
    return {
      ...base,
      replies,
    };
  });
}

// POST /quotations/:id/comments
export async function createComment(
  quotationId: string,
  partial: Omit<Comment, 'id' | 'createdAt' | 'replies' | 'quotationId'>,
): Promise<Comment> {
  const id = `CM-${Date.now()}`;
  const createdAt = new Date().toISOString();
  const comment: Comment = {
    id,
    quotationId,
    createdAt,
    replies: [],
    ...partial,
  };

  // Optimistic insert
  commentsState.commentsById[id] = comment;
  if (!commentsState.commentsByQuotationId[quotationId]) {
    commentsState.commentsByQuotationId[quotationId] = [];
  }
  commentsState.commentsByQuotationId[quotationId].unshift(id);
  notifyComments();

  try {
    await delay(1000);
    return comment;
  } catch (error) {
    // Rollback on error
    delete commentsState.commentsById[id];
    commentsState.commentsByQuotationId[quotationId] =
      commentsState.commentsByQuotationId[quotationId].filter((cid) => cid !== id);
    commentsState.error = 'Failed to post comment';
    notifyComments();
    throw error;
  }
}

// POST /comments/:id/replies
export async function createReply(
  commentId: string,
  partial: Omit<Reply, 'id' | 'createdAt' | 'commentId'>,
): Promise<Reply> {
  const id = `RP-${Date.now()}`;
  const createdAt = new Date().toISOString();
  const reply: Reply = {
    id,
    commentId,
    createdAt,
    ...partial,
  };

  // Optimistic insert
  commentsState.repliesById[id] = reply;
  notifyComments();

  try {
    await delay(1000);
    return reply;
  } catch (error) {
    // Rollback on error
    delete commentsState.repliesById[id];
    commentsState.error = 'Failed to post reply';
    notifyComments();
    throw error;
  }
}

