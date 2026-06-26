import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Table,
  Button,
  Input,
  Select,
  Space,
  Modal,
  Form,
  Slider,
  Tag,
  Popconfirm,
  Upload,
  notification,
  Row,
  Col,
  Card,
  Tooltip,
  Typography
} from 'antd';
import {
  PlusOutlined,
  UploadOutlined,
  DownloadOutlined,
  SearchOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  ClearOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

const { Title, Text } = Typography;
const { Option } = Select;
const { TextArea } = Input;

export const Leads: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Filters State
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [source, setSource] = useState<string | undefined>(undefined);
  const [assignedTo, setAssignedTo] = useState<string | undefined>(undefined);
  const [scoreRange, setScoreRange] = useState<[number, number]>([0, 100]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<any>(null);

  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  // Fetch Leads List with Filters & Pagination
  const { data, isLoading } = useQuery({
    queryKey: ['leads', search, status, source, assignedTo, scoreRange, page, limit],
    queryFn: async () => {
      const res = await api.get('/leads', {
        params: {
          search,
          status,
          source,
          assignedTo,
          scoreMin: scoreRange[0],
          scoreMax: scoreRange[1],
          page,
          limit,
        },
      });
      return res.data;
    },
  });

  // Fetch Users (for assignment dropdown) - Admin / Manager only
  const { data: users } = useQuery({
    queryKey: ['usersList'],
    queryFn: async () => {
      if (user?.role === 'Agent') return [];
      const res = await api.get('/users');
      return res.data;
    },
    enabled: user?.role !== 'Agent',
  });

  // Create Lead Mutation
  const createLeadMutation = useMutation({
    mutationFn: async (values: any) => {
      return api.post('/leads', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setIsCreateModalOpen(false);
      form.resetFields();
      notification.success({ message: 'Lead created successfully' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to create lead' });
    },
  });

  // Edit Lead Mutation
  const editLeadMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: any }) => {
      return api.put(`/leads/${id}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setEditingLead(null);
      editForm.resetFields();
      notification.success({ message: 'Lead updated successfully' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to update lead' });
    },
  });

  // Delete Lead Mutation
  const deleteLeadMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      notification.success({ message: 'Lead deleted successfully' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to delete lead' });
    },
  });

  const handleCreateSubmit = (values: any) => {
    createLeadMutation.mutate(values);
  };

  const handleEditSubmit = (values: any) => {
    if (editingLead) {
      editLeadMutation.mutate({ id: editingLead._id, values });
    }
  };

  const openQuickEdit = (record: any) => {
    setEditingLead(record);
    editForm.setFieldsValue({
      name: record.name,
      email: record.email,
      phone: record.phone,
      company: record.company,
      source: record.source,
      score: record.score,
      assignedTo: record.assignedTo?._id,
      notes: record.notes,
    });
  };

  const handleCSVExport = async () => {
    try {
      const response = await api.get('/leads/export', {
        responseType: 'blob',
        params: { status, source, assignedTo, scoreMin: scoreRange[0], scoreMax: scoreRange[1] },
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'leads_export.csv');
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
    } catch (err) {
      notification.error({ message: 'Failed to export CSV' });
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatus(undefined);
    setSource(undefined);
    setAssignedTo(undefined);
    setScoreRange([0, 100]);
    setPage(1);
  };

  // Antd Table columns definitions
  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: any) => (
        <span style={{ fontWeight: 600, cursor: 'pointer', color: 'var(--primary-color)' }} onClick={() => navigate(`/leads/${record._id}`)}>
          {text}
        </span>
      ),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Company',
      dataIndex: 'company',
      key: 'company',
      render: (text: string) => text || '-',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (val: string) => {
        let badgeClass = 'badge-cold';
        if (val === 'Cool') badgeClass = 'badge-cool';
        if (val === 'Hot') badgeClass = 'badge-hot';
        return <span className={`ant-tag ${badgeClass}`}>{val}</span>;
      },
    },
    {
      title: 'Score',
      dataIndex: 'score',
      key: 'score',
      render: (score: number) => {
        let color = 'default';
        if (score >= 71) color = 'red';
        else if (score >= 31) color = 'blue';
        return <Tag color={color}>{score}/100</Tag>;
      },
    },
    {
      title: 'Assigned Agent',
      dataIndex: 'assignedTo',
      key: 'assignedTo',
      render: (assigned: any) => assigned?.name || <Text type="secondary">Unassigned</Text>,
    },
    {
      title: 'Source',
      dataIndex: 'source',
      key: 'source',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_text: any, record: any) => (
        <Space size="middle">
          <Tooltip title="View Details">
            <Button
              shape="circle"
              icon={<EyeOutlined />}
              onClick={() => navigate(`/leads/${record._id}`)}
            />
          </Tooltip>
          <Tooltip title="Quick Edit">
            <Button
              shape="circle"
              icon={<EditOutlined />}
              onClick={() => openQuickEdit(record)}
            />
          </Tooltip>
          {(user?.role === 'Admin' || user?.role === 'Manager') && (
            <Popconfirm
              title="Delete this lead?"
              description="This will permanently delete comments and reminders."
              onConfirm={() => deleteLeadMutation.mutate(record._id)}
              okText="Yes"
              cancelText="No"
            >
              <Tooltip title="Delete">
                <Button
                  shape="circle"
                  danger
                  icon={<DeleteOutlined />}
                />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  // CSV Import upload properties
  const uploadProps = {
    name: 'file',
    multiple: false,
    action: `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/leads/import`,
    headers: {
      Authorization: `Bearer ${api.defaults.headers.common['Authorization']?.toString().split(' ')[1] || ''}`, // wait, interceptor has accessor
    },
    withCredentials: true,
    onChange(info: any) {
      if (info.file.status === 'done') {
        notification.success({ message: info.file.response?.message || 'CSV Imported successfully' });
        queryClient.invalidateQueries({ queryKey: ['leads'] });
        setIsImportModalOpen(false);
      } else if (info.file.status === 'error') {
        notification.error({ message: info.file.response?.message || 'CSV Import failed' });
      }
    },
  };

  return (
    <div>
      {/* Top Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>Leads Management</Title>
          <Text type="secondary">Create, update, analyze, and process client relationships.</Text>
        </div>

        <Space size="small" style={{ flexWrap: 'wrap' }}>
          {(user?.role === 'Admin' || user?.role === 'Manager') && (
            <>
              <Button icon={<UploadOutlined />} onClick={() => setIsImportModalOpen(true)}>
                Import CSV
              </Button>
              <Button icon={<DownloadOutlined />} onClick={handleCSVExport}>
                Export CSV
              </Button>
            </>
          )}
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCreateModalOpen(true)} style={{ borderRadius: '6px' }}>
            Add Lead
          </Button>
        </Space>
      </div>

      {/* Filter panel */}
      <Card className="glass-panel" style={{ marginBottom: 20 }} bodyStyle={{ padding: '16px' }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={6}>
            <Input
              prefix={<SearchOutlined style={{ color: 'var(--text-muted)' }} />}
              placeholder="Search by name, email, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              allowClear
            />
          </Col>
          
          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Status"
              value={status}
              onChange={setStatus}
              style={{ width: '100%' }}
              allowClear
            >
              <Option value="Cold">Cold</Option>
              <Option value="Cool">Cool</Option>
              <Option value="Hot">Hot</Option>
            </Select>
          </Col>

          <Col xs={12} sm={6} md={4}>
            <Select
              placeholder="Source"
              value={source}
              onChange={setSource}
              style={{ width: '100%' }}
              allowClear
            >
              <Option value="Manual Entry">Manual Entry</Option>
              <Option value="Website">Website</Option>
              <Option value="Referral">Referral</Option>
              <Option value="Campaign">Campaign</Option>
              <Option value="CSV Import">CSV Import</Option>
            </Select>
          </Col>

          {user?.role !== 'Agent' && (
            <Col xs={24} sm={12} md={5}>
              <Select
                placeholder="Assignee"
                value={assignedTo}
                onChange={setAssignedTo}
                style={{ width: '100%' }}
                allowClear
              >
                {users?.map((u: any) => (
                  <Option key={u._id} value={u._id}>{u.name} ({u.role})</Option>
                ))}
              </Select>
            </Col>
          )}

          <Col xs={24} md={5} style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button icon={<ClearOutlined />} onClick={handleResetFilters} style={{ width: '100%' }}>
              Reset Filters
            </Button>
          </Col>
        </Row>

        <Row style={{ marginTop: 12 }}>
          <Col span={24} md={12}>
            <Text type="secondary" style={{ fontSize: 12 }}>Filter by Score: {scoreRange[0]} - {scoreRange[1]}</Text>
            <Slider
              range
              min={0}
              max={100}
              value={scoreRange}
              onChange={(val) => setScoreRange(val as [number, number])}
            />
          </Col>
        </Row>
      </Card>

      {/* Leads Table */}
      <Table
        columns={columns}
        dataSource={data?.leads || []}
        rowKey="_id"
        loading={isLoading}
        pagination={{
          current: page,
          pageSize: limit,
          total: data?.pagination?.totalLeads || 0,
          onChange: (p, s) => {
            setPage(p);
            setLimit(s);
          },
          showSizeChanger: true,
        }}
        className="glass-panel"
        style={{ overflowX: 'auto' }}
      />

      {/* Add Lead Modal */}
      <Modal
        title="Add New Lead"
        open={isCreateModalOpen}
        onCancel={() => setIsCreateModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleCreateSubmit} initialValues={{ score: 10, source: 'Manual Entry' }}>
          <Form.Item name="name" label="Lead Name" rules={[{ required: true, message: 'Please enter name' }]}>
            <Input placeholder="John Doe" />
          </Form.Item>
          
          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email', message: 'Please enter valid email' }]}>
            <Input placeholder="john@example.com" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="phone" label="Phone">
                <Input placeholder="+123456789" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="company" label="Company">
                <Input placeholder="Acme Corp" />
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
                </Select>
              </Form.Item>
            </Col>
            {user?.role !== 'Agent' && (
              <Col span={12}>
                <Form.Item name="assignedTo" label="Assign To">
                  <Select placeholder="Select User" allowClear>
                    {users?.map((u: any) => (
                      <Option key={u._id} value={u._id}>{u.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            )}
          </Row>

          <Form.Item name="score" label="Lead Score (Auto Status mapping)">
            <Slider min={0} max={100} marks={{ 0: 'Cold', 31: 'Cool', 71: 'Hot' }} />
          </Form.Item>

          <Form.Item name="notes" label="Notes">
            <TextArea rows={3} placeholder="Initial comments or summary details..." />
          </Form.Item>

          <Form.Item style={{ display: 'flex', justifyContent: 'flex-end', margin: 0 }}>
            <Space>
              <Button onClick={() => setIsCreateModalOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={createLeadMutation.isPending}>
                Create Lead
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Quick Edit Modal */}
      <Modal
        title="Quick Edit Lead"
        open={!!editingLead}
        onCancel={() => setEditingLead(null)}
        footer={null}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleEditSubmit}>
          <Form.Item name="name" label="Lead Name" rules={[{ required: true, message: 'Please enter name' }]}>
            <Input />
          </Form.Item>
          
          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email', message: 'Please enter valid email' }]}>
            <Input />
          </Form.Item>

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
                <Form.Item name="assignedTo" label="Assign To">
                  <Select placeholder="Select User" allowClear>
                    {users?.map((u: any) => (
                      <Option key={u._id} value={u._id}>{u.name}</Option>
                    ))}
                  </Select>
                </Form.Item>
              </Col>
            )}
          </Row>

          <Form.Item name="score" label="Lead Score">
            <Slider min={0} max={100} marks={{ 0: 'Cold', 31: 'Cool', 71: 'Hot' }} />
          </Form.Item>

          <Form.Item name="notes" label="Notes">
            <TextArea rows={3} />
          </Form.Item>

          <Form.Item style={{ display: 'flex', justifyContent: 'flex-end', margin: 0 }}>
            <Space>
              <Button onClick={() => setEditingLead(null)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={editLeadMutation.isPending}>
                Save Changes
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        title="Import Leads via CSV"
        open={isImportModalOpen}
        onCancel={() => setIsImportModalOpen(false)}
        footer={null}
      >
        <div style={{ marginBottom: 20 }}>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Upload a CSV file containing columns matching the following template headers:<br />
            <code>Name, Email, Phone, Company, Source, Score, Notes</code>
          </Text>
        </div>
        <Upload.Dragger {...uploadProps}>
          <p className="ant-upload-drag-icon">
            <UploadOutlined style={{ fontSize: 32, color: 'var(--primary-color)' }} />
          </p>
          <p className="ant-upload-text">Click or drag CSV file to this area to upload</p>
          <p className="ant-upload-hint">Support for a single CSV file upload only.</p>
        </Upload.Dragger>
      </Modal>
    </div>
  );
};
