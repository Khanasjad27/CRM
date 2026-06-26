import React, { useState } from 'react';
import { Form, Input, Button, Alert, Typography, Divider } from 'antd';
import { MailOutlined, LockOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text } = Typography;

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const onFinish = async (values: any) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDemoLogin = (email: string) => {
    form.setFieldsValue({
      email,
      password: 'password123',
    });
    form.submit();
  };

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: 'var(--font-heading)' }}>Welcome Back</Title>
        <Text type="secondary">Sign in to your LeadFlow account</Text>
      </div>

      {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 20, borderRadius: '8px' }} />}

      <Form form={form} name="login_form" onFinish={onFinish} layout="vertical" size="large">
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
          rules={[{ required: true, message: 'Please enter your password' }]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />}
            placeholder="Password"
          />
        </Form.Item>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
          <Link to="/forgot-password" style={{ color: 'var(--primary-color)', fontSize: 13 }}>
            Forgot Password?
          </Link>
        </div>

        <Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block style={{ borderRadius: '8px', background: 'linear-gradient(135deg, var(--primary-color) 0%, var(--primary-hover) 100%)', border: 0, height: '42px' }}>
            Sign In
          </Button>
        </Form.Item>
      </Form>

      <Divider style={{ margin: '16px 0', fontSize: 12 }}>Demo Fast Login</Divider>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: 16 }}>
        <Button size="small" onClick={() => triggerDemoLogin('admin@crm.com')} style={{ fontSize: 11 }}>
          Admin
        </Button>
        <Button size="small" onClick={() => triggerDemoLogin('manager@crm.com')} style={{ fontSize: 11 }}>
          Manager
        </Button>
        <Button size="small" onClick={() => triggerDemoLogin('agent@crm.com')} style={{ fontSize: 11 }}>
          Agent
        </Button>
      </div>

      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <Text style={{ fontSize: 13 }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
            Create one
          </Link>
        </Text>
      </div>
    </div>
  );
};
