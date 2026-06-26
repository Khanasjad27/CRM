import React, { useState } from 'react';
import { Form, Input, Button, Alert, Typography } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const { Title, Text } = Typography;

export const ResetPassword: React.FC = () => {
  const { resetPassword } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const navigate = useNavigate();

  const onFinish = async (values: any) => {
    if (!token) {
      setStatus('error');
      setMessage('Missing validation token. Please follow the link in your email.');
      return;
    }
    
    setStatus('submitting');
    try {
      await resetPassword(values.password, token);
      setStatus('success');
      setMessage('Password reset successful. You can now login.');
    } catch (err: any) {
      setStatus('error');
      setMessage(err.message || 'Failed to reset password.');
    }
  };

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ marginBottom: 4, fontFamily: 'var(--font-heading)' }}>Reset Password</Title>
        <Text type="secondary">Enter your new account password</Text>
      </div>

      {!token && (
        <Alert
          message="Invalid Link"
          description="This password reset link is invalid or has expired. Please request a new link."
          type="error"
          showIcon
          style={{ marginBottom: 20, borderRadius: '8px' }}
        />
      )}

      {status === 'success' && (
        <div style={{ textAlign: 'center' }}>
          <Alert message={message} type="success" showIcon style={{ borderRadius: '8px', marginBottom: 20 }} />
          <Button type="primary" onClick={() => navigate('/login')} block style={{ borderRadius: '8px' }}>
            Go to Login
          </Button>
        </div>
      )}

      {status === 'error' && <Alert message={message} type="error" showIcon style={{ marginBottom: 20, borderRadius: '8px' }} />}

      {token && status !== 'success' && (
        <Form name="reset_form" onFinish={onFinish} layout="vertical" size="large">
          <Form.Item
            name="password"
            rules={[
              { required: true, message: 'Please enter a new password' },
              { min: 6, message: 'Password must be at least 6 characters' },
            ]}
          >
            <Input.Password prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="New Password" />
          </Form.Item>

          <Form.Item
            name="confirm"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Please confirm your new password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('The passwords do not match!'));
                },
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined style={{ color: 'var(--text-muted)' }} />} placeholder="Confirm Password" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={status === 'submitting'} block style={{ borderRadius: '8px', background: 'linear-gradient(135deg, var(--primary-color) 0%, var(--primary-hover) 100%)', border: 0, height: '42px', marginTop: 12 }}>
              Reset Password
            </Button>
          </Form.Item>
        </Form>
      )}
    </div>
  );
};
