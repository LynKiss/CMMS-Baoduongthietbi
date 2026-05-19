"use client";

import { useCallback, useState, useEffect } from "react";
import { Avatar, Button, Input, List, Popconfirm, Space, Tag, Typography, message } from "antd";
import { UserOutlined, DeleteOutlined, ClockCircleOutlined, MessageOutlined } from "@ant-design/icons";
import MDEditor from "@uiw/react-md-editor";
import { apiRequest } from "@/lib/api";
import { authStorage } from "@/lib/auth/storage";
import { AuthUser } from "@/lib/auth/types";

const { TextArea } = Input;

interface CommentUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface CommentReply {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  user: CommentUser;
}

interface TicketComment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  isEdited: boolean;
  user: CommentUser;
  replies: CommentReply[];
}

interface TicketCommentsProps {
  ticketId: string;
  currentUser: AuthUser | null;
}

// Custom Comment component
function CustomComment({
  author,
  avatar,
  content,
  datetime,
  children,
}: {
  author: React.ReactNode;
  avatar: React.ReactNode;
  content: React.ReactNode;
  datetime: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
      <div style={{ flexShrink: 0 }}>{avatar}</div>
      <div style={{ flex: 1 }}>
        <div style={{ marginBottom: 4 }}>{author}</div>
        <div style={{ marginBottom: 8 }}>{content}</div>
        <div style={{ fontSize: 12, color: "#999" }}>{datetime}</div>
        {children}
      </div>
    </div>
  );
}

export function TicketComments({ ticketId, currentUser }: TicketCommentsProps) {
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [lastCount, setLastCount] = useState(0);
  const token = authStorage.getToken();

  const fetchComments = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest<{ rows: TicketComment[]; count: number }>(
        `/tickets/${ticketId}/comments`,
        { token }
      );
      setComments(data.rows || []);
      if (data.count !== lastCount) {
        setLastCount(data.count);
      }
    } catch (fetchError) {
      console.error("Failed to fetch comments:", fetchError);
    }
  }, [lastCount, ticketId, token]);

  useEffect(() => {
    fetchComments();
    const interval = setInterval(fetchComments, 5000);
    return () => clearInterval(interval);
  }, [fetchComments]);

  const handlePostComment = async () => {
    if (!newComment.trim() || !token) return;
    setSubmitting(true);
    try {
      await apiRequest(`/tickets/${ticketId}/comments`, {
        token,
        method: "POST",
        body: { content: newComment },
      });
      setNewComment("");
      await fetchComments();
      message.success("Bình luận đã được đăng");
    } catch {
      message.error("Không thể đăng bình luận");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (parentCommentId: string) => {
    if (!replyContent.trim() || !token) return;
    setSubmitting(true);
    try {
      await apiRequest(`/tickets/${ticketId}/comments`, {
        token,
        method: "POST",
        body: { content: replyContent, parentCommentId },
      });
      setReplyContent("");
      setReplyingTo(null);
      await fetchComments();
      message.success("Phản hồi đã được đăng");
    } catch {
      message.error("Không thể đăng phản hồi");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!token) return;
    try {
      await apiRequest(`/comments/${commentId}`, {
        token,
        method: "DELETE",
      });
      await fetchComments();
      message.success("Bình luận đã được xóa");
    } catch {
      message.error("Không thể xóa bình luận");
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("vi-VN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getRoleTag = (role: string) => {
    const roleConfig: Record<string, { color: string; label: string }> = {
      ADMIN: { color: "red", label: "Quản trị viên" },
      TECHNICIAN: { color: "blue", label: "Kỹ thuật viên" },
      USER: { color: "default", label: "Người dùng" },
    };
    const config = roleConfig[role] || { color: "default", label: role };
    return <Tag color={config.color}>{config.label}</Tag>;
  };

  const CommentContent = ({ content, isEdited }: { content: string; isEdited: boolean }) => (
    <div>
      <div data-color-mode="light">
        <MDEditor.Markdown
          source={content}
          style={{ background: "transparent", padding: 0, fontSize: 14, lineHeight: 1.6 }}
        />
      </div>
      {isEdited && (
        <Typography.Text type="secondary" style={{ fontSize: 12, fontStyle: "italic" }}>
          {" "}(đã chỉnh sửa)
        </Typography.Text>
      )}
    </div>
  );

  return (
    <div style={{ marginTop: 24 }}>
      <Typography.Title level={4}><MessageOutlined /> Thảo luận ({comments.length})</Typography.Title>

      <List
        className="comment-list"
        itemLayout="horizontal"
        dataSource={comments}
        locale={{ emptyText: "Chưa có bình luận nào." }}
        renderItem={(comment) => (
          <li key={comment.id}>
            <CustomComment
              author={
                <Space>
                  <span style={{ fontWeight: 600 }}>{comment.user.name}</span>
                  {getRoleTag(comment.user.role)}
                </Space>
              }
              avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: "#1890ff" }} />}
              content={<CommentContent content={comment.content} isEdited={comment.isEdited} />}
              datetime={
                <Space>
                  <span>
                    <ClockCircleOutlined style={{ marginRight: 4 }} />
                    {formatTime(comment.createdAt)}
                  </span>
                  {currentUser?.id === comment.user.id && (
                    <Popconfirm
                      title="Xóa bình luận?"
                      onConfirm={() => handleDelete(comment.id)}
                      okText="Xóa"
                      cancelText="Hủy"
                    >
                      <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                  <Button
                    type="text"
                    size="small"
                    onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                  >
                    <MessageOutlined /> Phản hồi
                  </Button>
                </Space>
              }
            >
              {replyingTo === comment.id && (
                <div style={{ marginLeft: 48, marginTop: 12 }}>
                  <CustomComment
                    author={<span style={{ fontWeight: 600 }}>{currentUser?.name}</span>}
                    avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: "#52c41a" }} />}
                    datetime={<span>Đang trả lời...</span>}
                    content={
                      <>
                        <TextArea
                          rows={3}
                          value={replyContent}
                          onChange={(e) => setReplyContent(e.target.value)}
                          placeholder={`Phản hồi ${comment.user.name}...`}
                          autoFocus
                        />
                        <Space style={{ marginTop: 8, justifyContent: "flex-end" }}>
                          <Button size="small" onClick={() => { setReplyingTo(null); setReplyContent(""); }}>
                            Hủy
                          </Button>
                          <Button type="primary" size="small" onClick={() => handleReply(comment.id)} loading={submitting}>
                            Gửi phản hồi
                          </Button>
                        </Space>
                      </>
                    }
                  />
                </div>
              )}

              {comment.replies && comment.replies.length > 0 && (
                <List
                  dataSource={comment.replies}
                  renderItem={(reply) => (
                    <CustomComment
                      key={reply.id}
                      author={
                        <Space>
                          <span style={{ fontWeight: 600 }}>{reply.user.name}</span>
                          {getRoleTag(reply.user.role)}
                        </Space>
                      }
                      avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: "#722ed1" }} size={32} />}
                      content={<CommentContent content={reply.content} isEdited={reply.isEdited} />}
                      datetime={
                        <Space>
                          <span>
                            <ClockCircleOutlined style={{ marginRight: 4 }} />
                            {formatTime(reply.createdAt)}
                          </span>
                          {currentUser?.id === reply.user.id && (
                            <Popconfirm
                              title="Xóa phản hồi?"
                              onConfirm={() => handleDelete(reply.id)}
                              okText="Xóa"
                              cancelText="Hủy"
                            >
                              <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                            </Popconfirm>
                          )}
                        </Space>
                      }
                    />
                  )}
                />
              )}
            </CustomComment>
          </li>
        )}
      />

      {currentUser && (
        <CustomComment
          author={<span style={{ fontWeight: 600 }}>{currentUser.name}</span>}
          avatar={<Avatar icon={<UserOutlined />} style={{ backgroundColor: "#52c41a" }} />}
          datetime={<span>Viết bình luận...</span>}
          content={
            <>
              <div data-color-mode="light">
                <MDEditor
                  value={newComment}
                  onChange={(val) => setNewComment(val || "")}
                  height={120}
                  preview="edit"
                  hideToolbar={false}
                  enableScroll={false}
                />
              </div>
              <Space style={{ marginTop: 12, justifyContent: "flex-end" }}>
                <Button
                  type="primary"
                  onClick={handlePostComment}
                  loading={submitting}
                  disabled={!newComment.trim()}
                >
                  Gửi bình luận
                </Button>
              </Space>
            </>
          }
        />
      )}
    </div>
  );
}
