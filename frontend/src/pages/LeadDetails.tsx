import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Card,
  Row,
  Col,
  Button,
  Descriptions,
  Slider,
  Select,
  Input,
  Form,
  Space,
  List,
  Avatar,
  DatePicker,
  Checkbox,
  Typography,
  Divider,
  Spin,
  notification,
  Mentions,
  Tag,
  Empty
} from 'antd';
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  MessageOutlined,
  HistoryOutlined,
  SaveOutlined,
  DeleteOutlined,
  UserOutlined,
  ClockCircleOutlined,
  FireOutlined,
  PlusOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { TextArea } = Input;

export const LeadDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Component States
  const [commentText, setCommentText] = useState('');
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderDate, setNewReminderDate] = useState<dayjs.Dayjs | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [detailsForm] = Form.useForm();

  // Queries
  const { data: lead, isLoading: isLeadLoading } = useQuery({
    queryKey: ['lead', id],
    queryFn: async () => {
      const res = await api.get(`/leads/${id}`);
      return res.data;
    },
  });

  const { data: comments, isLoading: isCommentsLoading } = useQuery({
    queryKey: ['comments', id],
    queryFn: async () => {
      const res = await api.get(`/comments/${id}`);
      return res.data;
    },
  });

  const { data: reminders, isLoading: isRemindersLoading } = useQuery({
    queryKey: ['reminders', id],
    queryFn: async () => {
      const res = await api.get(`/reminders?leadId=${id}`);
      return res.data;
    },
  });

  const { data: activities, isLoading: isActivitiesLoading } = useQuery({
    queryKey: ['activities', id],
    queryFn: async () => {
      const res = await api.get(`/leads/${id}/activity`);
      return res.data;
    },
  });

  const { data: users } = useQuery({
    queryKey: ['usersList'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data;
    },
  });

  // Mutations
  const updateLeadMutation = useMutation({
    mutationFn: async (values: any) => {
      return api.put(`/leads/${id}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead', id] });
      queryClient.invalidateQueries({ queryKey: ['activities', id] });
      setIsEditing(false);
      notification.success({ message: 'Lead details updated' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to update details' });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (values: { message: string; leadId: string; mentions: string[] }) => {
      return api.post('/comments', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      queryClient.invalidateQueries({ queryKey: ['activities', id] });
      setCommentText('');
      notification.success({ message: 'Comment added' });
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId: string) => {
      return api.delete(`/comments/${commentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      notification.success({ message: 'Comment deleted' });
    },
  });

  const addReminderMutation = useMutation({
    mutationFn: async (values: { title: string; dueDate: Date; leadId: string }) => {
      return api.post('/reminders', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders', id] });
      setNewReminderTitle('');
      setNewReminderDate(null);
      notification.success({ message: 'Reminder created' });
    },
  });

  const toggleReminderMutation = useMutation({
    mutationFn: async ({ rId, completed }: { rId: string; completed: boolean }) => {
      return api.put(`/reminders/${rId}`, { completed });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders', id] });
      notification.success({ message: 'Reminder status updated' });
    },
  });

  const deleteReminderMutation = useMutation({
    mutationFn: async (rId: string) => {
      return api.delete(`/reminders/${rId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders', id] });
      notification.success({ message: 'Reminder deleted' });
    },
  });

  if (isLeadLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="Loading Lead details..." />
      </div>
    );
  }

  if (!lead) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px' }} className="glass-panel">
        <Empty description="Lead not found or access denied." />
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/leads')} style={{ marginTop: '16px' }}>
          Back to Leads
        </Button>
      </Card>
    );
  }

  // Handle Mentions Search
  const mentionOptions = users?.map((u: any) => ({
    value: u.name,
    label: u.name,
    key: u._id,
  })) || [];

  // Handle Comment Submission (Resolving mentions IDs)
  const handleCommentSubmit = () => {
    if (!commentText.trim()) return;

    const parsedMentions: string[] = [];
    users?.forEach((u: any) => {
      if (commentText.includes(`@${u.name}`)) {
        parsedMentions.push(u._id);
      }
    });

    addCommentMutation.mutate({
      message: commentText,
      leadId: id!,
      mentions: parsedMentions,
    });
  };

  const handleReminderSubmit = () => {
    if (!newReminderTitle.trim() || !newReminderDate) return;
    addReminderMutation.mutate({
      title: newReminderTitle,
      dueDate: newReminderDate.toDate(),
      leadId: id!,
    });
  };

  const startEditing = () => {
    setIsEditing(true);
    detailsForm.setFieldsValue({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      source: lead.source,
      score: lead.score,
      assignedTo: lead.assignedTo?._id,
      notes: lead.notes,
    });
  };

  const onDetailsSubmit = (values: any) => {
    updateLeadMutation.mutate(values);
  };

  const getStatusBadgeClass = (status: string) => {
    if (status === 'Cool') return 'badge-cool';
    if (status === 'Hot') return 'badge-hot';
    return 'badge-cold';
  };

  return (
    <div>
      {/* Top Breadcrumb Header */}
      <div style={{ marginBottom: 20 }}>
        <Button icon={<ArrowLeftOutlined />} type="text" onClick={() => navigate('/leads')} style={{ color: 'var(--text-primary)' }}>
          Back to Leads
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        {/* Left Side: Lead Profile & Details */}
        <Col xs={24} lg={15}>
          <Card
            title={
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <Space>
                  <Title level={4} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>{lead.name}</Title>
                  <span className={`ant-tag ${getStatusBadgeClass(lead.status)}`}>{lead.status}</span>
                  {lead.status === 'Hot' && <Tag color="error" icon={<FireOutlined />}>Escalated</Tag>}
                </Space>
                {!isEditing && (
                  <Button icon={<SaveOutlined />} onClick={startEditing}>
                    Edit Details
                  </Button>
                )}
              </div>
            }
            className="glass-panel"
            bordered={false}
            style={{ marginBottom: 16 }}
          >
            {isEditing ? (
              <Form form={detailsForm} layout="vertical" onFinish={onDetailsSubmit}>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="name" label="Name" rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
                      <Input />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="phone" label="Phone">
                      <Input />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item name="company" label="Company">
                      <Input />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item name="source" label="Source">
                      <Select>
                        <Option value="Manual Entry">Manual Entry</Option>
                        <Option value="Website">Website</Option>
                        <Option value="Referral">Referral</Option>
                        <Option value="Campaign">Campaign</Option>
                        <Option value="CSV Import">CSV Import</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  {user?.role !== 'Agent' && (
                    <Col span={12}>
                      <Form.Item name="assignedTo" label="Assigned Owner">
                        <Select placeholder="Unassigned" allowClear>
                          {users?.map((u: any) => (
                            <Option key={u._id} value={u._id}>{u.name} ({u.role})</Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </Col>
                  )}
                </Row>

                <Form.Item name="score" label="Lead Score (Evaluates automatic triggers)">
                  <Slider min={0} max={100} marks={{ 0: 'Cold', 31: 'Cool', 71: 'Hot' }} />
                </Form.Item>

                <Form.Item name="notes" label="Notes / Profile Summary">
                  <TextArea rows={4} />
                </Form.Item>

                <Form.Item style={{ display: 'flex', justifyContent: 'flex-end', margin: 0 }}>
                  <Space>
                    <Button onClick={() => setIsEditing(false)}>Cancel</Button>
                    <Button type="primary" htmlType="submit" loading={updateLeadMutation.isPending}>
                      Save details
                    </Button>
                  </Space>
                </Form.Item>
              </Form>
            ) : (
              <div>
                <Descriptions column={2} bordered size="small" style={{ marginBottom: 20 }}>
                  <Descriptions.Item label="Email">{lead.email}</Descriptions.Item>
                  <Descriptions.Item label="Phone">{lead.phone || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Company">{lead.company || '-'}</Descriptions.Item>
                  <Descriptions.Item label="Lead Source">{lead.source}</Descriptions.Item>
                  <Descriptions.Item label="Lead Score">
                    <Tag color={lead.score >= 71 ? 'red' : lead.score >= 31 ? 'blue' : 'default'}>
                      {lead.score}/100
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Assigned Owner">
                    {lead.assignedTo?.name || 'Unassigned'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Created At">
                    {new Date(lead.createdAt).toLocaleString()}
                  </Descriptions.Item>
                </Descriptions>
                
                <Title level={5}>Profile Notes</Title>
                <Paragraph style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 8, minHeight: 60 }}>
                  {lead.notes || 'No profile notes added yet.'}
                </Paragraph>
              </div>
            )}
          </Card>

          {/* Discussions/Comments Thread */}
          <Card
            title={
              <Space>
                <MessageOutlined />
                <span>Discussion Thread ({comments?.length || 0})</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
          >
            <List
              dataSource={comments || []}
              loading={isCommentsLoading}
              locale={{ emptyText: 'No comments yet. Start the conversation!' }}
              renderItem={(cmt: any) => (
                <List.Item
                  actions={
                    cmt.userId?._id === user?.id || user?.role === 'Admin'
                      ? [<Button type="text" danger icon={<DeleteOutlined />} onClick={() => deleteCommentMutation.mutate(cmt._id)} />]
                      : []
                  }
                  style={{ padding: '12px 0' }}
                >
                  <List.Item.Meta
                    avatar={
                      <Avatar src={cmt.userId?.avatar || undefined} icon={!cmt.userId?.avatar ? <UserOutlined /> : undefined} />
                    }
                    title={
                      <Space>
                        <Text strong>{cmt.userId?.name || 'Deleted User'}</Text>
                        <Tag color="cyan">{cmt.userId?.role}</Tag>
                        <Text type="secondary" style={{ fontSize: 11 }}>
                          {new Date(cmt.createdAt).toLocaleString()}
                        </Text>
                      </Space>
                    }
                    description={
                      <Paragraph style={{ margin: 0, color: 'var(--text-primary)' }}>
                        {/* Highlight mentions in text */}
                        {cmt.message.split(' ').map((word: string, i: number) => {
                          if (word.startsWith('@')) {
                            return <Text key={i} strong style={{ color: 'var(--primary-color)' }}>{word} </Text>;
                          }
                          return word + ' ';
                        })}
                      </Paragraph>
                    }
                  />
                </List.Item>
              )}
            />

            <Divider style={{ margin: '16px 0' }} />

            <Space direction="vertical" style={{ width: '100%' }}>
              <Mentions
                rows={3}
                placeholder="Write a comment... Use @ to mention team members"
                value={commentText}
                onChange={setCommentText}
                options={mentionOptions}
                style={{ width: '100%', borderRadius: 8 }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="primary"
                  onClick={handleCommentSubmit}
                  loading={addCommentMutation.isPending}
                  disabled={!commentText.trim()}
                >
                  Add Comment
                </Button>
              </div>
            </Space>
          </Card>
        </Col>

        {/* Right Side: Follow-up Reminders & Activity Logs */}
        <Col xs={24} lg={9}>
          {/* Reminders Panel */}
          <Card
            title={
              <Space>
                <CalendarOutlined />
                <span>Follow-up Reminders</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
            style={{ marginBottom: 16 }}
          >
            <List
              dataSource={reminders || []}
              loading={isRemindersLoading}
              locale={{ emptyText: 'No scheduled reminders.' }}
              renderItem={(rem: any) => (
                <List.Item
                  actions={[
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => deleteReminderMutation.mutate(rem._id)}
                    />
                  ]}
                  style={{ padding: '8px 0' }}
                >
                  <List.Item.Meta
                    avatar={
                      <Checkbox
                        checked={rem.completed}
                        onChange={() => toggleReminderMutation.mutate({ rId: rem._id, completed: !rem.completed })}
                      />
                    }
                    title={
                      <Text delete={rem.completed} strong={!rem.completed} style={{ fontSize: 13 }}>
                        {rem.title}
                      </Text>
                    }
                    description={
                      <Space style={{ fontSize: 11, color: rem.completed ? 'var(--text-muted)' : 'var(--danger-color)' }}>
                        <ClockCircleOutlined />
                        <span>{new Date(rem.dueDate).toLocaleString()}</span>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />

            <Divider style={{ margin: '16px 0' }} />

            <Space direction="vertical" style={{ width: '100%' }}>
              <Text strong style={{ fontSize: 12 }}>Create New Reminder</Text>
              <Input
                placeholder="Follow-up call details..."
                value={newReminderTitle}
                onChange={(e) => setNewReminderTitle(e.target.value)}
              />
              <Row gutter={8}>
                <Col span={16}>
                  <DatePicker
                    showTime
                    style={{ width: '100%' }}
                    value={newReminderDate}
                    onChange={setNewReminderDate}
                    placeholder="Select Date & Time"
                  />
                </Col>
                <Col span={8}>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={handleReminderSubmit}
                    disabled={!newReminderTitle.trim() || !newReminderDate}
                    loading={addReminderMutation.isPending}
                    block
                  >
                    Add
                  </Button>
                </Col>
              </Row>
            </Space>
          </Card>

          {/* Activity Logs Panel */}
          <Card
            title={
              <Space>
                <HistoryOutlined />
                <span>Audit Trail History</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
          >
            <List
              dataSource={activities || []}
              loading={isActivitiesLoading}
              locale={{ emptyText: 'No activity logged yet.' }}
              renderItem={(act: any) => (
                <List.Item style={{ padding: '10px 0' }}>
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        size="small"
                        src={act.userId?.avatar || undefined}
                        icon={!act.userId?.avatar ? <UserOutlined /> : undefined}
                      />
                    }
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', fontSize: 12 }}>
                        <Text strong>{act.userId?.name || 'System'}</Text>
                        <Text type="secondary" style={{ fontSize: 10 }}>
                          {dayjs(act.createdAt).format('MMM DD, HH:mm')}
                        </Text>
                      </div>
                    }
                    description={
                      <Text style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {act.action}
                      </Text>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};
