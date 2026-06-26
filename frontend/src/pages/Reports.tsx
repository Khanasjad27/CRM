import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Card, Row, Col, Spin, Typography, Space } from 'antd';
import {
  PieChartOutlined,
  BarChartOutlined,
  LineChartOutlined,
  SlidersOutlined,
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
  LineChart,
  Line,
  FunnelChart,
  Funnel,
  LabelList
} from 'recharts';

const { Title, Text, Paragraph } = Typography;

export const Reports: React.FC = () => {
  const { user } = useAuth();

  // Fetch Dashboard Stats (contains all formatted chart data)
  const { data, isLoading, error } = useQuery({
    queryKey: ['reportsStats'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return res.data;
    },
  });

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="Compiling analytics reports..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="glass-panel" style={{ textAlign: 'center', padding: '40px' }}>
        <Text type="danger">Failed to retrieve report data.</Text>
      </Card>
    );
  }

  const { charts } = data;
  const statusColors = ['#94a3b8', '#38bdf8', '#f87171'];
  const funnelColors = ['#6366f1', '#818cf8', '#a5b4fc', '#c7d2fe'];

  const funnelChartData = charts.funnelData.map((item: any, idx: number) => ({
    ...item,
    fill: funnelColors[idx % funnelColors.length],
  }));

  const isAdminOrManager = user?.role === 'Admin' || user?.role === 'Manager';

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>Reports & Analytics</Title>
        <Text type="secondary">Gain deep insights into leads distribution, agent activity, and funnel conversions.</Text>
      </div>

      <Row gutter={[16, 16]}>
        {/* Sales Funnel Analysis (Full Width) */}
        <Col span={24}>
          <Card
            title={
              <Space>
                <SlidersOutlined style={{ color: 'var(--primary-color)' }} />
                <span>Sales Conversion Funnel</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
          >
            <Row gutter={[32, 16]} align="middle">
              <Col xs={24} md={12}>
                <div style={{ height: '300px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <FunnelChart>
                      <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                      <Funnel dataKey="value" data={funnelChartData} isAnimationActive>
                        <LabelList position="right" fill="var(--text-secondary)" dataKey="stage" stroke="none" style={{ fontSize: 12 }} />
                      </Funnel>
                    </FunnelChart>
                  </ResponsiveContainer>
                </div>
              </Col>
              <Col xs={24} md={12}>
                <Title level={4}>Understanding the Funnel</Title>
                <Paragraph>
                  The pipeline groups leads into four distinct stages based on their activity score:
                </Paragraph>
                <ul>
                  <li><Text strong>Contacted (Score 0-20)</Text>: New leads that have been imported or manually logged.</li>
                  <li><Text strong>Qualified (Score 21-50)</Text>: Leads showing active interest (engaged in communications).</li>
                  <li><Text strong>Proposal (Score 51-75)</Text>: High-value opportunities in negotiation.</li>
                  <li><Text strong>Closed Won (Score 76-100)</Text>: Finalized conversions driving team revenue.</li>
                </ul>
              </Col>
            </Row>
          </Card>
        </Col>

        {/* Lead Status Breakdown (Half Width) */}
        <Col xs={24} md={12}>
          <Card
            title={
              <Space>
                <PieChartOutlined style={{ color: 'var(--accent-color)' }} />
                <span>Lead Category Distribution</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
            style={{ height: '400px' }}
          >
            <div style={{ height: '260px' }}>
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
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ textAlign: 'center', marginTop: 10 }}>
              <Text type="secondary">Ratio of Cold, Cool, and Hot contacts.</Text>
            </div>
          </Card>
        </Col>

        {/* Monthly Leads Acquisition (Half Width) */}
        <Col xs={24} md={12}>
          <Card
            title={
              <Space>
                <BarChartOutlined style={{ color: 'var(--success-color)' }} />
                <span>Acquisition Trend (Last 6 Months)</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
            style={{ height: '400px' }}
          >
            <div style={{ height: '300px' }}>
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

        {/* Conversion Rate Line Chart (Full Width) */}
        <Col span={24}>
          <Card
            title={
              <Space>
                <LineChartOutlined style={{ color: 'var(--warning-color)' }} />
                <span>Conversion Performance Rate</span>
              </Space>
            }
            className="glass-panel"
            bordered={false}
          >
            <div style={{ height: '280px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.monthlyTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="month" stroke="var(--text-secondary)" />
                  <YAxis stroke="var(--text-secondary)" />
                  <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                  {/* Simulate conversion rate fluctuation around baseline */}
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Conversion Target Index"
                    stroke="var(--warning-color)"
                    strokeWidth={3}
                    activeDot={{ r: 8 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>

        {/* User Productivity Graph - Restrict to Admin / Manager */}
        {isAdminOrManager ? (
          <Col span={24}>
            <Card
              title={
                <Space>
                  <FireOutlined style={{ color: 'var(--danger-color)' }} />
                  <span>Agent Productivity Metrics</span>
                </Space>
              }
              className="glass-panel"
              bordered={false}
            >
              <div style={{ height: '350px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.userProductivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="name" stroke="var(--text-secondary)" />
                    <YAxis stroke="var(--text-secondary)" />
                    <Tooltip contentStyle={{ background: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderRadius: 8 }} />
                    <Legend />
                    <Bar dataKey="cold" name="Cold Contacts" stackId="a" fill="#94a3b8" />
                    <Bar dataKey="cool" name="Cool Contacts" stackId="a" fill="#38bdf8" />
                    <Bar dataKey="hot" name="Hot Contacts" stackId="a" fill="#f87171" />
                    <Bar dataKey="conversion" name="Conversion Pct (%)" fill="#6366f1" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
        ) : (
          <Col span={24}>
            <Card className="glass-panel" style={{ textAlign: 'center', padding: '24px' }}>
              <Text type="secondary">Team productivity metrics are restricted to Admin/Manager roles.</Text>
            </Card>
          </Col>
        )}
      </Row>
    </div>
  );
};
