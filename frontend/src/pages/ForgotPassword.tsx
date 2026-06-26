import React, { useState } from 'react';
import { Form, Input, Button, Alert, Typography } from 'antd';
import { MailOutlined, ArrowLeftOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text } = Typography;

export const ForgotPassword: React.FC = () => {
  const { forgotPassword } = useAuth();
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const [devResetLink, setDevResetLink] = useState<string | undefined>(undefined);

  const onFinish = async (values: any) => {
    setStatus('submitting');
    setDevResetLink(undefined);
    try {
      const data = await forgotPassword(values.email);
      setStatus('success');
      setMessage(data.message || 'Password reset email sent.');
      if (data.devResetLink) {
        setDevResetLink(data.devResetLink);
      }
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Failed to request password reset link.');
    }
  };

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: 'var(--font-heading)' }}>Forgot Password</Title>
        <Text type="secondary">Enter your email to receive a reset link</Text>
      </div>

      {status === 'success' && (
        <div style={{ marginBottom: 20 }}>
          <Alert message={message} type="success" showIcon style={{ borderRadius: '8px', marginBottom: 12 }} />
          {devResetLink && (
            <div className="glass-panel" style={{ padding: '16px', background: 'var(--bg-tertiary)', border: '1px dashed var(--primary-color)', borderRadius: '8px', textAlign: 'center' }}>
              <Text strong style={{ display: 'block', marginBottom: 8, fontSize: 12, color: 'var(--text-secondary)' }}>[DEV MODE] Bypass SMTP Log:</Text>
              <Button type="primary" size="small" onClick={() => window.open(devResetLink, '_self')} style={{ borderRadius: '4px' }}>
                Open Reset Form
              </Button>
            </div>
          )}
        </div>
      )}

      {status === 'error' && <Alert message={message} type="error" showIcon style={{ marginBottom: 20, borderRadius: '8px' }} />}

      {status !== 'success' && (
        <Form name="forgot_form" onFinish={onFinish} layout="vertical" size="large">
          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Please enter a valid email address' },
            ]}
          >
            <Input prefix={<MailOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="Email Address" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={status === 'submitting'} block style={{ borderRadius: '8px', background: 'linear-gradient(135deg, var(--primary-color) 0%, var(--primary-hover) 100%)', border: 0, height: '42px', marginTop: 12 }}>
              Send Reset Link
            </Button>
          </Form.Item>
        </Form>
      )}

      <div style={{ textAlign: 'center', marginTop: 16 }}>
        <Link to="/login" style={{ color: 'var(--text-secondary)', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <ArrowLeftOutlined style={{ fontSize: 11 }} /> Back to Sign In
        </Link>
      </div>
    </div>
  );
};
