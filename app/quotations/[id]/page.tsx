'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import AppLayout from '../../app-layout';
import { useAuth } from '@/src/context/AuthContext';
import { getStatusColor, permissions } from '@/src/lib/permissions';
import {
  getQuotationById,
  updateQuotation,
  updateQuotationStatus,
  subscribe,
  fetchCommentsForQuotation,
  getCommentsForQuotation,
  subscribeComments,
  getCommentsState,
  createComment,
  createReply,
} from '@/src/store/quotationsStore';
import { Comment, Role } from '@/src/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Check, X } from 'lucide-react';

type CommentTreeNode = {
  id: string;
  authorName: string;
  authorRole: Role;
  content: string;
  createdAt: string;
  children: CommentTreeNode[];
};

interface CommentThreadProps {
  node: CommentTreeNode;
  depth?: number;
  userRole?: Role;
  canReply: boolean;
  replyDrafts: Record<string, string>;
  replyLoading: Record<string, boolean>;
  onReplyChange: (id: string, value: string) => void;
  onReplySubmit: (id: string) => void;
}

function CommentThread({
  node,
  depth = 0,
  userRole,
  canReply,
  replyDrafts,
  replyLoading,
  onReplyChange,
  onReplySubmit,
}: CommentThreadProps) {
  const visibleChildren =
    userRole != null ? node.children.filter((child) => child.authorRole === userRole) : node.children;

  const replyText = replyDrafts[node.id] ?? '';
  const isReplySaving = !!replyLoading[node.id];

  const containerClasses =
    depth === 0 ? 'space-y-4' : 'space-y-4 ml-6 border-l-2 border-border pl-4';

  return (
    <div className={containerClasses}>
      {/* Main Comment */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="font-semibold text-foreground">{node.authorName}</span>
          <Badge variant="outline" className="text-xs capitalize">
            {node.authorRole.replace('_', ' ')}
          </Badge>
          <span className="text-xs text-muted-foreground">{new Date(node.createdAt).toLocaleString()}</span>
        </div>
        <p className="text-foreground">{node.content}</p>
      </div>

      {/* Child Replies */}
      {visibleChildren.length > 0 && (
        <div className="space-y-4">
          {visibleChildren.map((child) => (
            <CommentThread
              key={child.id}
              node={child}
              depth={depth + 1}
              userRole={userRole}
              canReply={canReply}
              replyDrafts={replyDrafts}
              replyLoading={replyLoading}
              onReplyChange={onReplyChange}
              onReplySubmit={onReplySubmit}
            />
          ))}
        </div>
      )}

      {/* Reply Input */}
      {canReply && (
        <div className="mt-4 pt-4 border-t border-border">
          <Textarea
            placeholder="Write a reply..."
            className="min-h-20 resize-none text-sm"
            value={replyText}
            onChange={(e) => onReplyChange(node.id, e.target.value)}
          />
          <div className="flex justify-end gap-2 mt-2">
            <Button
              size="sm"
              onClick={() => onReplySubmit(node.id)}
              disabled={isReplySaving}
            >
              {isReplySaving ? 'Replying...' : 'Reply'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuotationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editedClientName, setEditedClientName] = useState('');
  const [editedAmount, setEditedAmount] = useState('');
  const [clientNameError, setClientNameError] = useState('');
  const [amountError, setAmountError] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [quotationId] = useState(() => params.id as string);
  const [quotation, setQuotation] = useState(() => getQuotationById(quotationId) ?? null);
  const [comments, setComments] = useState<Comment[]>(() => getCommentsForQuotation(quotationId));
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyLoading, setReplyLoading] = useState<Record<string, boolean>>({});

  // Keep quotation in sync with global quotations store
  useEffect(() => {
    const unsubscribe = subscribe(() => {
      const updated = getQuotationById(quotationId);
      if (updated) {
        setQuotation(updated);
      }
    });
    return () => unsubscribe();
  }, [quotationId]);

  // Keep comments in sync with comments store
  useEffect(() => {
    const unsubscribe = subscribeComments(() => {
      const state = getCommentsState();
      setComments(getCommentsForQuotation(quotationId));
      setCommentsLoading(state.isLoading);
      setCommentsError(state.error);
    });

    const load = async () => {
      setCommentsLoading(true);
      setCommentsError(null);
      await fetchCommentsForQuotation(quotationId);
    };
    load();

    return () => unsubscribe();
  }, [quotationId]);

  // Warn on browser refresh / tab close when there are unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const validateClientName = (value: string) => {
    if (!value.trim()) {
      return 'Client name is required';
    }
    return '';
  };

  const validateAmount = (value: string) => {
    if (!value.trim()) {
      return 'Amount is required';
    }
    const num = Number(value);
    if (Number.isNaN(num)) {
      return 'Amount must be a number';
    }
    if (num <= 0) {
      return 'Amount must be a positive number';
    }
    return '';
  };

  const recomputeUnsaved = (nextName: string, nextAmount: string) => {
    if (!quotation) return;
    const originalName = quotation.clientName;
    const originalAmount = quotation.amount.toString();
    const dirty = nextName.trim() !== originalName || nextAmount.trim() !== originalAmount;
    setHasUnsavedChanges(dirty);
  };

  const confirmNavigation = (navigate: () => void) => {
    if (!hasUnsavedChanges || window.confirm('You have unsaved changes. Discard them and leave this page?')) {
      setHasUnsavedChanges(false);
      navigate();
    }
  };

  if (!quotation) {
    return (
      <AppLayout>
        <div className="p-8 text-center">
          <p className="text-muted-foreground">Quotation not found</p>
        </div>
      </AppLayout>
    );
  }

  const handleEdit = () => {
    setIsEditing(true);
    setEditedClientName(quotation.clientName);
    setEditedAmount(quotation.amount.toString());
    setClientNameError('');
    setAmountError('');
    setHasUnsavedChanges(false);
  };

  const handleSave = async () => {
    const nameError = validateClientName(editedClientName);
    const amtError = validateAmount(editedAmount);
    setClientNameError(nameError);
    setAmountError(amtError);

    if (nameError || amtError) {
      // Do not proceed with save until errors are resolved
      return;
    }

    const parsedAmount = Number(editedAmount);

    setIsUpdating(true);
    await updateQuotation(quotation.id, {
      clientName: editedClientName,
      amount: parsedAmount,
    });
    setIsUpdating(false);
    setIsEditing(false);
    setHasUnsavedChanges(false);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedClientName(quotation.clientName);
    setEditedAmount(quotation.amount.toString());
    setClientNameError('');
    setAmountError('');
    setHasUnsavedChanges(false);
  };

  const handleStatusChange = async (newStatus: 'Approved' | 'Rejected') => {
    setIsUpdating(true);
    await updateQuotationStatus(quotation.id, newStatus);
    setIsUpdating(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const handlePostComment = async () => {
    if (!user || !permissions.canComment(user.role) || !newCommentText.trim()) return;
    setIsPostingComment(true);

    try {
      await createComment(quotation.id, {
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        content: newCommentText.trim(),
      });
      setNewCommentText('');
    } catch {
      // error is handled via comments store error state
    } finally {
      setIsPostingComment(false);
    }
  };

  const handleReplyChange = (commentId: string, value: string) => {
    setReplyDrafts((prev) => ({ ...prev, [commentId]: value }));
  };

  const handlePostReply = async (commentId: string) => {
    if (!user || !permissions.canReply(user.role)) return;
    const text = replyDrafts[commentId]?.trim();
    if (!text) return;

    setReplyLoading((prev) => ({ ...prev, [commentId]: true }));
    setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }));

    try {
      await createReply(commentId, {
        authorId: user.id,
        authorName: user.name,
        authorRole: user.role,
        content: text,
      });
    } finally {
      setReplyLoading((prev) => ({ ...prev, [commentId]: false }));
    }
  };

  const commentsStateSnapshot = getCommentsState();
  const allReplies = Object.values(commentsStateSnapshot.repliesById);

  const buildChildren = (parentId: string): CommentTreeNode[] => {
    const direct = allReplies.filter((reply) => reply.commentId === parentId);
    return direct.map((reply) => ({
      id: reply.id,
      authorName: reply.authorName,
      authorRole: reply.authorRole,
      content: reply.content,
      createdAt: reply.createdAt,
      children: buildChildren(reply.id),
    }));
  };

  const commentTree: CommentTreeNode[] = comments.map((comment) => ({
    id: comment.id,
    authorName: comment.authorName,
    authorRole: comment.authorRole,
    content: comment.content,
    createdAt: comment.createdAt,
    children: buildChildren(comment.id),
  }));

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Navigation */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => confirmNavigation(() => router.push('/quotations'))}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Quotations
          </Button>
        </div>

        {/* Quotation Header */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between pb-4">
            <div>
              <CardTitle className="text-2xl tracking-tight text-foreground">{quotation.id}</CardTitle>
              <p className="mt-2 text-sm text-muted-foreground/90">Created {formatDate(quotation.createdAt)}</p>
            </div>
            <Badge className={`${getStatusColor(quotation.status)} border text-base px-3 py-1`}>
              {quotation.status}
            </Badge>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Editable Fields */}
            <div className="grid grid-cols-2 gap-6">
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Client Name</Label>
                {isEditing && permissions.canEdit(user?.role!) ? (
                  <>
                    <Input
                      value={editedClientName}
                      onChange={(e) => {
                        const value = e.target.value;
                        setEditedClientName(value);
                        setClientNameError(validateClientName(value));
                        recomputeUnsaved(value, editedAmount);
                      }}
                      className={`mt-2 ${clientNameError ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                    />
                    {clientNameError && (
                      <p className="mt-1 text-xs text-destructive">{clientNameError}</p>
                    )}
                  </>
                ) : (
                  <p className="mt-2 font-semibold text-foreground">{quotation.clientName}</p>
                )}
              </div>
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Amount</Label>
                {isEditing && permissions.canEdit(user?.role!) ? (
                  <>
                    <Input
                      value={editedAmount}
                      onChange={(e) => {
                        const value = e.target.value;
                        setEditedAmount(value);
                        setAmountError(validateAmount(value));
                        recomputeUnsaved(editedClientName, value);
                      }}
                      className={`mt-2 ${amountError ? 'border-destructive focus-visible:ring-destructive' : ''}`}
                      type="number"
                    />
                    {amountError && (
                      <p className="mt-1 text-xs text-destructive">{amountError}</p>
                    )}
                  </>
                ) : (
                  <p className="mt-2 font-semibold text-foreground">
                    ${quotation.amount.toLocaleString()}
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            {quotation.description && (
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Description</Label>
                <p className="mt-2 text-foreground">{quotation.description}</p>
              </div>
            )}

            {/* Last Updated */}
            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Last updated {formatDate(quotation.lastUpdated)}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4 flex-wrap">
              {permissions.canEdit(user?.role!) && (
                <>
                  {!isEditing ? (
                    <Button onClick={handleEdit} variant="outline">
                      Edit
                    </Button>
                  ) : (
                    <>
                      <Button
                        onClick={handleSave}
                        disabled={isUpdating}
                      >
                        {isUpdating ? 'Saving...' : 'Save Changes'}
                      </Button>
                      <Button onClick={handleCancelEdit} variant="outline">
                        Cancel
                      </Button>
                    </>
                  )}
                </>
              )}

              {permissions.canApprove(user?.role!) && quotation.status === 'Pending' && (
                <Button
                  onClick={() => handleStatusChange('Approved')}
                  disabled={isUpdating}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Approve
                </Button>
              )}

              {permissions.canReject(user?.role!) && quotation.status === 'Pending' && (
                <Button
                  onClick={() => handleStatusChange('Rejected')}
                  disabled={isUpdating}
                  variant="outline"
                  className="border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <X className="w-4 h-4 mr-2" />
                  Reject
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Comments Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight text-foreground">Comments & Discussion</h2>

          {permissions.canComment(user?.role!) && (
            <Card className="bg-card/80">
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <Textarea
                    placeholder="Add a comment..."
                    className="min-h-24 resize-none"
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      onClick={handlePostComment}
                      disabled={isPostingComment}
                    >
                      {isPostingComment ? 'Posting...' : 'Post Comment'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Existing Comments */}
          <div className="space-y-4">
            {commentsError && (
              <p className="text-sm text-destructive">Failed to load comments: {commentsError}</p>
            )}
            {commentsLoading && comments.length === 0 ? (
              <Card className="p-4 bg-card/80">
                <p className="text-sm text-muted-foreground">Loading comments…</p>
              </Card>
            ) : comments.length > 0 ? (
              commentTree.map((node) => (
                <Card key={node.id}>
                  <CardContent className="pt-6">
                    <CommentThread
                      node={node}
                      depth={0}
                      userRole={user?.role}
                      canReply={permissions.canReply(user?.role!)}
                      replyDrafts={replyDrafts}
                      replyLoading={replyLoading}
                      onReplyChange={handleReplyChange}
                      onReplySubmit={handlePostReply}
                    />
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="p-8 text-center bg-card/80">
                <p className="text-muted-foreground">
                  {permissions.canComment(user?.role!)
                    ? 'No comments yet. Be the first to comment!'
                    : 'No comments on this quotation.'}
                </p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
