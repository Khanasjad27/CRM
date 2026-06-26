import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Table, Button, Space, Modal, Form, Input, Select, Avatar, Popconfirm, Tag, notification, Typography, Empty, Card } from 'antd';
import { UserOutlined, PlusOutlined, DeleteOutlined, EditOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const { Option } = Select;

export const Team: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);

  const [createForm] = Form.useForm();
  const [editForm] = Form.useForm();

  // Queries
  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data;
    },
  });

  // Mutations
  const createUserMutation = useMutation({
    mutationFn: async (values: any) => {
      // Registers new user
      return api.post('/auth/register', values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setIsCreateOpen(false);
      createForm.resetFields();
      notification.success({ message: 'Team member added successfully' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to create user' });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: any }) => {
      return api.put(`/users/${id}`, values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditingUser(null);
      editForm.resetFields();
      notification.success({ message: 'User updated successfully' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to update user' });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      notification.success({ message: 'User deleted successfully' });
    },
    onError: (err: any) => {
      notification.error({ message: err.response?.data?.message || 'Failed to delete user' });
    },
  });

  const handleCreateSubmit = (values: any) => {
    createUserMutation.mutate(values);
  };

  const handleEditSubmit = (values: any) => {
    if (editingUser) {
      updateUserMutation.mutate({ id: editingUser._id, values });
    }
  };

  const openEditModal = (record: any) => {
    setEditingUser(record);
    editForm.setFieldsValue({
      name: record.name,
      email: record.email,
      role: record.role,
    });
  };

  const getRoleTagColor = (role: string) => {
    if (role === 'Admin') return 'volcano';
    if (role === 'Manager') return 'blue';
    return 'green';
  };

  // Check roles permissions
  const isAdmin = user?.role === 'Admin';
  const isManager = user?.role === 'Manager';

  if (!isAdmin && !isManager) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px' }} className="glass-panel">
        <Empty description="Access denied: Team management requires Admin or Manager permissions." />
      </Card>
    );
  }

  const columns = [
    {
      title: 'Avatar',
      dataIndex: 'avatar',
      key: 'avatar',
      render: (avatar: string) => (
        <Avatar src={avatar || undefined} icon={!avatar ? <UserOutlined /> : undefined} style={{ backgroundColor: 'var(--primary-color)' }} />
      ),
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
    },
    {
      title: 'Email Address',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => <Tag color={getRoleTagColor(role)}>{role.toUpperCase()}</Tag>,
    },
    {
      title: 'Created At',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_text: any, record: any) => (
        <Space size="middle">
          {isAdmin ? (
            <>
              <Button
                shape="circle"
                icon={<EditOutlined />}
                onClick={() => openEditModal(record)}
              />
              <Popconfirm
                title="Delete this user?"
                description="This user will be permanently removed."
                onConfirm={() => deleteUserMutation.mutate(record._id)}
                disabled={record._id === user?.id} // Cannot delete oneself
                okText="Yes"
                cancelText="No"
              >
                <Button
                  shape="circle"
                  danger
                  icon={<DeleteOutlined />}
                  disabled={record._id === user?.id}
                />
              </Popconfirm>
            </>
          ) : (
            <Text type="secondary" style={{ fontSize: 11 }}>Admin controls only</Text>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>Team Directory</Title>
          <Text type="secondary">Manage agents, administrators, managers, and permission roles.</Text>
        </div>

        {isAdmin && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsCreateOpen(true)} style={{ borderRadius: '6px' }}>
            Add Member
          </Button>
        )}
      </div>

      {/* Users table */}
      <Table
        columns={columns}
        dataSource={users || []}
        rowKey="_id"
        loading={isLoading}
        className="glass-panel"
        style={{ overflowX: 'auto' }}
      />

      {/* Add User Modal */}
      <Modal
        title="Add New Team Member"
        open={isCreateOpen}
        onCancel={() => setIsCreateOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={createForm} layout="vertical" onFinish={handleCreateSubmit} initialValues={{ role: 'Agent' }}>
          <Form.Item name="name" label="Full Name" rules={[{ required: true, message: 'Please enter name' }]}>
            <Input placeholder="Jane Smith" />
          </Form.Item>

          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email', message: 'Please enter valid email' }]}>
            <Input placeholder="jane.smith@leadflowcrm.com" />
          </Form.Item>

          <Form.Item name="password" label="Temporary Password" rules={[{ required: true, min: 6, message: 'Please set password (min 6 chars)' }]}>
            <Input.Password placeholder="••••••••" />
          </Form.Item>

          <Form.Item name="role" label="System Role" rules={[{ required: true }]}>
            <Select>
              <Option value="Agent">Agent (Can only manage assigned leads)</Option>
              <Option value="Manager">Manager (Can manage agents & view reports)</Option>
              <Option value="Admin">Admin (Full system and directory access)</Option>
            </Select>
          </Form.Item>

          <Form.Item style={{ display: 'flex', justifyContent: 'flex-end', margin: 0 }}>
            <Space>
              <Button onClick={() => setIsCreateOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={createUserMutation.isPending}>
                Create User
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        title="Edit Team Member Role"
        open={!!editingUser}
        onCancel={() => setEditingUser(null)}
        footer={null}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" onFinish={handleEditSubmit}>
          <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
            <Input />
          </Form.Item>

          <Form.Item name="email" label="Email Address" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>

          <Form.Item name="role" label="System Role" rules={[{ required: true }]}>
            <Select>
              <Option value="Agent">Agent</Option>
              <Option value="Manager">Manager</Option>
              <Option value="Admin">Admin</Option>
            </Select>
          </Form.Item>

          <Form.Item style={{ display: 'flex', justifyContent: 'flex-end', margin: 0 }}>
            <Space>
              <Button onClick={() => setEditingUser(null)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={updateUserMutation.isPending}>
                Save Changes
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
