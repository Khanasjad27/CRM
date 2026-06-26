import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, Col, Row, Statistic, Spin, List, Typography, Space, Button, Checkbox, Avatar, Tag, Empty } from 'antd';
import {
  UserOutlined,
  FolderOpenOutlined,
  DollarCircleOutlined,
  PercentageOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  ArrowRightOutlined,
  FireOutlined
} from '@ant-design/icons';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  FunnelChart,
  Funnel,
  LabelList
} from 'recharts';
import { useNavigate, Link } from 'react-router-dom';

const { Title, Text } = Typography;

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Fetch Dashboard Aggregated Data
  const { data, isLoading, error } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return res.data;
    },
    refetchInterval: 30000, // auto refetch every 30s
  });

  // Fetch Today's Tasks
  const { data: activeReminders, isLoading: remindersLoading } = useQuery({
    queryKey: ['myReminders'],
    queryFn: async () => {
      const res = await api.get('/reminders?completed=false');
      return res.data;
    },
  });

  // Complete task mutation
  const completeTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.put(`/reminders/${id}`, { completed: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['myReminders'] });
    },
  });

  if (isLoading || remindersLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="Aggregating LeadFlow CRM metrics..." />
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Text type="danger">Failed to load dashboard metrics. Please try again later.</Text>
      </div>
    );
  }

  const { metrics, charts, recentActivities } = data;

  // Recharts colors
  const statusColors = ['#94a3b8', '#38bdf8', '#f87171']; // Cold, Cool, Hot
  const funnelColors = ['#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe'];

  // format Funnel Data for Recharts Funnel
  const funnelChartData = charts.funnelData.map((item: any, idx: number) => ({
    ...item,
    fill: funnelColors[idx % funnelColors.length],
  }));

  return (
    <div>
      {/* Header section */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>
          Welcome back, {user?.name}
        </Title>
        <Text type="secondary">Here is an overview of LeadFlow CRM activity.</Text>
      </div>

      {/* Stats Cards Row */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card className="glass-panel" bordered={false}>
            <Statistic
              title={<span style={{ color: 'var(--text-secondary)' }}>Total Leads</span>}
              value={metrics.totalLeads}
              valueStyle={{ color: 'var(--text-primary)', fontWeight: 800 }}
              prefix={<FolderOpenOutlined style={{ color: 'var(--primary-color)', marginRight: 8 }} />}
            />
          </Card>
        </Col>

        {user?.role !== 'Agent' && (
          <Col xs={24} sm={12} md={6}>
            <Card className="glass-panel" bordered={false}>
              <Statistic
                title={<span style={{ color: 'var(--text-secondary)' }}>Total Users</span>}
                value={metrics.totalUsers}
                valueStyle={{ color: 'var(--text-primary)', fontWeight: 800 }}
                prefix={<UserOutlined style={{ color: 'var(--accent-color)', marginRight: 8 }} />}
              />
            </Card>
          </Col>
        )}

        <Col xs={24} sm={12} md={user?.role === 'Agent' ? 8 : 6}>
          <Card className="glass-panel" bordered={false}>
            <Statistic
              title={<span style={{ color: 'var(--text-secondary)' }}>Pipeline Revenue</span>}
              value={metrics.totalRevenue}
              precision={0}
              valueStyle={{ color: 'var(--text-primary)', fontWeight: 800 }}
              prefix={<DollarCircleOutlined style={{ color: 'var(--success-color)', marginRight: 8 }} />}
              suffix={<span style={{ fontSize: '13px', color: 'var(--text-muted)' }}> USD</span>}
            />
          </Card>
        </Col>

        <Col xs={24} sm={12} md={user?.role === 'Agent' ? 8 : 6}>
          <Card className="glass-panel" bordered={false}>
            <Statistic
              title={<span style={{ color: 'var(--text-secondary)' }}>Conversion Rate</span>}
              value={metrics.conversionRate}
              precision={1}
              valueStyle={{ color: 'var(--text-primary)', fontWeight: 800 }}
              prefix={<PercentageOutlined style={{ color: 'var(--warning-color)', marginRight: 8 }} />}
              suffix="%"
            />
          </Card>
        </Col>

        {user?.role === 'Agent' && (
          <Col xs={24} sm={12} md={8}>
            <Card className="glass-panel" bordered={false}>
              <Statistic
                title={<span style={{ color: 'var(--text-secondary)' }}>Active Reminders</span>}
                value={metrics.totalReminders}
                valueStyle={{ color: 'var(--text-primary)', fontWeight: 800 }}
                prefix={<CalendarOutlined style={{ color: 'var(--danger-color)', marginRight: 8 }} />}
              />
            </Card>
          </Col>
        )}
      </Row>

      {/* Row for Charts (Pie Chart & Monthly Leads & Funnel) */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        {/* Status Pie Chart */}
        <Col xs={24} lg={8}>
          <Card title="Lead status distribution" className="glass-panel" bordered={false} style={{ height: '380px' }}>
            <div style={{ height: '240px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {charts.statusData.map((_entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={statusColors[index % statusColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* Monthly Leads Bar Chart */}
        <Col xs={24} lg={8}>
          <Card title="Monthly lead acquisition" className="glass-panel" bordered={false} style={{ height: '380px' }}>
            <div style={{ height: '280px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" />
                  <YAxis stroke="var(--text-secondary)" />
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                  <Bar dataKey="count" fill="var(--primary-color)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* Sales Funnel Chart */}
        <Col xs={24} lg={8}>
          <Card title="Sales Pipeline Funnel" className="glass-panel" bordered={false} style={{ height: '380px' }}>
            <div style={{ height: '280px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <FunnelChart>
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                  <Funnel
                    dataKey="value"
                    data={funnelChartData}
                    isAnimationActive
                  >
                    <LabelList position="right" fill="var(--text-secondary)" dataKey="stage" stroke="none" style={{ fontSize: 11 }} />
                  </Funnel>
                </FunnelChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      {/* Row for User Productivity & Tasks List & Activities */}
      <Row gutter={[16, 16]}>
        {/* User Productivity Chart (Managers / Admin) */}
        {user?.role !== 'Agent' && (
          <Col xs={24} lg={12}>
            <Card title="User Productivity" className="glass-panel" bordered={false} style={{ minHeight: '400px' }}>
              <div style={{ height: '320px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.userProductivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                    <Legend />
                    <Bar dataKey="cold" name="Cold Leads" stackId="a" fill="#94a3b8" />
                    <Bar dataKey="cool" name="Cool Leads" stackId="a" fill="#38bdf8" />
                    <Bar dataKey="hot" name="Hot Leads" stackId="a" fill="#f87171" />
                    <Bar dataKey="conversion" name="Conversion %" fill="#818cf8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
        )}

        {/* Task list reminders (Agent / Manager) */}
        <Col xs={24} lg={user?.role === 'Agent' ? 12 : 12}>
          <Card
            title={
              <Space>
                <CheckSquareOutlined style={{ color: 'var(--primary-color)' }} />
                <span>My Follow-ups ({activeReminders?.length || 0})</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
            style={{ height: '400px', display: 'flex', flexDirection: 'column' }}
            bodyStyle={{ flex: 1, overflowY: 'auto' }}
          >
            <List
              dataSource={activeReminders?.slice(0, 5) || []}
              locale={{ emptyText: <Empty description="All tasks caught up!" image={Empty.PRESENTED_IMAGE_SIMPLE} /> }}
              renderItem={(task: any) => (
                <List.Item
                  actions={[
                    <Button
                      type="text"
                      size="small"
                      icon={<ArrowRightOutlined />}
                      onClick={() => navigate(`/leads/${task.leadId?._id}`)}
                    >
                      View Lead
                    </Button>
                  ]}
                  style={{ padding: '12px 0' }}
                >
                  <List.Item.Meta
                    avatar={
                      <Checkbox
                        checked={task.completed}
                        onChange={() => completeTaskMutation.mutate(task._id)}
                      />
                    }
                    title={
                      <Space>
                        <Text strong={!task.completed}>{task.title}</Text>
                        {task.leadId?.status === 'Hot' && <Tag color="error" icon={<FireOutlined />}>Hot</Tag>}
                      </Space>
                    }
                    description={
                      <div>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Lead: {task.leadId?.name || 'Unknown'} | Co: {task.leadId?.company || 'None'}
                        </Text>
                        <div style={{ fontSize: 11, color: 'var(--danger-color)', marginTop: 2 }}>
                          Due: {new Date(task.dueDate).toLocaleDateString()} at {new Date(task.dueDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        {/* System Activity Stream */}
        <Col xs={24} lg={user?.role === 'Agent' ? 12 : 24} style={{ marginTop: user?.role === 'Agent' ? 0 : 16 }}>
          <Card title="Recent activity logs" className="glass-panel" bordered={false} style={{ minHeight: '400px' }}>
            <List
              dataSource={recentActivities}
              locale={{ emptyText: 'No recent activity' }}
              renderItem={(log: any) => (
                <List.Item style={{ padding: '12px 0' }}>
                  <List.Item.Meta
                    avatar={
                      <Avatar
                        src={log.userId?.avatar || undefined}
                        icon={!log.userId?.avatar ? <UserOutlined /> : undefined}
                        style={{ backgroundColor: 'var(--tertiary-color)' }}
                      />
                    }
                    title={
                      <Space>
                        <Text strong>{log.userId?.name || 'System'}</Text>
                        <Tag color="blue">{log.userId?.role || 'Service'}</Tag>
                      </Space>
                    }
                    description={
                      <div>
                        <Text style={{ fontSize: 13, color: 'var(--text-primary)' }}>{log.action}</Text>
                        <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                          {log.leadId && (
                            <Link to={`/leads/${log.leadId._id}`} style={{ fontSize: 11, color: 'var(--primary-color)' }}>
                              Lead: {log.leadId.name}
                            </Link>
                          )}
                          <Text type="secondary" style={{ fontSize: 11 }}>
                            {new Date(log.createdAt).toLocaleString()}
                          </Text>
                        </div>
                      </div>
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
