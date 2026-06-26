import React, { useState } from 'react';
import { Card, Form, Input, Button, Avatar, Upload, Tag, Divider, Typography, notification, Row, Col } from 'antd';
import { UserOutlined, UploadOutlined, SaveOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text } = Typography;

export const Profile: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [fileList, setFileList] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const handleUploadChange = ({ fileList: newFileList }: any) => {
    // Keep only the latest selected file
    setFileList(newFileList.slice(-1));
  };

  const onFinish = async (values: any) => {
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('email', values.email);
      
      if (fileList.length > 0 && fileList[0].originFileObj) {
        formData.append('avatar', fileList[0].originFileObj);
      }

      await updateProfile(formData);
      notification.success({ message: 'Profile updated successfully' });
      setFileList([]); // Clear file selection
    } catch (err: any) {
      notification.error({ message: err.message || 'Failed to update profile' });
    } finally {
      setSubmitting(false);
    }
  };

  const uploadProps = {
    beforeUpload: () => false, // Prevent auto upload
    fileList,
    onChange: handleUploadChange,
    maxCount: 1,
    listType: 'picture' as const,
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>My Profile</Title>
        <Text type="secondary">Update your account details and profile picture.</Text>
      </div>

      <Row gutter={[16, 16]}>
        {/* User Card */}
        <Col xs={24} md={8}>
          <Card className="glass-panel" bordered={false} style={{ textAlign: 'center' }}>
            <Avatar
              size={96}
              src={user?.avatar || undefined}
              icon={!user?.avatar ? <UserOutlined /> : undefined}
              style={{ backgroundColor: 'var(--primary-color)', marginBottom: 16 }}
            />
            <Title level={4} style={{ margin: '0 0 4px 0' }}>{user?.name}</Title>
            <Tag color={user?.role === 'Admin' ? 'volcano' : user?.role === 'Manager' ? 'blue' : 'green'}>
              {user?.role}
            </Tag>
            <Divider style={{ margin: '16px 0' }} />
            <Text type="secondary" style={{ fontSize: 12 }}>Registered Email:</Text>
            <div style={{ wordBreak: 'break-all', fontWeight: 500 }}>{user?.email}</div>
          </Card>
        </Col>

        {/* Profile Editor Form */}
        <Col xs={24} md={16}>
          <Card className="glass-panel" title="Edit Profile Details" bordered={false}>
            <Form
              form={form}
              layout="vertical"
              onFinish={onFinish}
              initialValues={{ name: user?.name, email: user?.email }}
            >
              <Form.Item
                name="name"
                label="Full Name"
                rules={[{ required: true, message: 'Please enter your name' }]}
              >
                <Input placeholder="John Doe" />
              </Form.Item>

              <Form.Item
                name="email"
                label="Email Address"
                rules={[
                  { required: true, message: 'Please enter your email' },
                  { type: 'email', message: 'Please enter a valid email address' },
                ]}
              >
                <Input placeholder="john@example.com" />
              </Form.Item>

              <Form.Item label="Upload Avatar Image">
                <Upload {...uploadProps}>
                  <Button icon={<UploadOutlined />}>Select Image File</Button>
                </Upload>
                <div style={{ marginTop: 6 }}>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    Supported formats: JPG, PNG, GIF. Max file size: 5MB.
                  </Text>
                </div>
              </Form.Item>

              <Divider style={{ margin: '24px 0' }} />

              <Form.Item style={{ margin: 0, display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={submitting}
                  style={{ borderRadius: '6px' }}
                >
                  Save Profile Changes
                </Button>
              </Form.Item>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  );
};
export default Profile;
