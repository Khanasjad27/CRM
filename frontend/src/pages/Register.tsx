import React, { useState } from 'react';
import { Form, Input, Button, Alert, Typography } from 'antd';
import { UserOutlined, MailOutlined, LockOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text } = Typography;

export const Register: React.FC = () => {
  const { register } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values: any) => {
    setError(null);
    setSubmitting(true);
    try {
      await register(values.name, values.email, values.password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: 'var(--font-heading)' }}>Get Started</Title>
        <Text type="secondary">Create a new LeadFlow account</Text>
      </div>

      {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 20, borderRadius: '8px' }} />}

      <Form name="register_form" onFinish={onFinish} layout="vertical" size="large">
        <Form.Item
          name="name"
          rules={[{ required: true, message: 'Please enter your full name' }]}
        >
          <Input prefix={<UserOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="Full Name" />
        </Form.Item>

        <Form.Item
          name="email"
          rules={[
            { required: true, message: 'Please enter your email' },
            { type: 'email', message: 'Please enter a valid email address' },
          ]}
        >
          <Input prefix={<MailOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="Email Address" />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[
            { required: true, message: 'Please choose a password' },
            { min: 6, message: 'Password must be at least 6 characters' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
            placeholder="Password"
          />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block style={{ borderRadius: '8px', background: 'linear-gradient(135deg, var(--primary-color) 0%, var(--primary-hover) 100%)', border: 0, height: '42px', marginTop: 12 }}>
            Register
          </Button>
        </Form.Item>
      </Form>

      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <Text style={{ fontSize: 13 }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
            Sign In
          </Link>
        </Text>
      </div>
    </div>
  );
};
