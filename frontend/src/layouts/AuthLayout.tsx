import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Spin } from 'antd';

export const AuthLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-primary)' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="auth-container">
      <style>{`
        .auth-container {
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          background: radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.15) 0%, transparent 40%),
                      radial-gradient(circle at 90% 80%, rgba(6, 182, 212, 0.15) 0%, transparent 40%),
                      var(--bg-primary);
          padding: 20px;
          position: relative;
          overflow: hidden;
          transition: background 0.3s ease;
        }
        
        .auth-blur-circle-1 {
          position: absolute;
          width: 300px;
          height: 300px;
          background: var(--primary-color);
          filter: blur(120px);
          opacity: 0.12;
          top: 10%;
          left: 10%;
          border-radius: 50%;
        }

        .auth-blur-circle-2 {
          position: absolute;
          width: 350px;
          height: 350px;
          background: var(--accent-color);
          filter: blur(130px);
          opacity: 0.12;
          bottom: 10%;
          right: 10%;
          border-radius: 50%;
        }

        .auth-card {
          width: 100%;
          max-width: 440px;
          position: relative;
          z-index: 10;
        }

        .auth-logo {
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-bottom: 24px;
          text-align: center;
        }

        .auth-logo-icon {
          font-size: 32px;
          background: linear-gradient(135deg, var(--primary-color) 0%, var(--accent-color) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          font-family: var(--font-heading);
          font-weight: 800;
          letter-spacing: -1px;
          margin-bottom: 4px;
        }

        .auth-logo-sub {
          font-size: 14px;
          color: var(--text-muted);
          font-weight: 500;
        }
      `}</style>
      <div className="auth-blur-circle-1"></div>
      <div className="auth-blur-circle-2"></div>
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">LeadFlow CRM</div>
          <div className="auth-logo-sub">Premium Customer Relationship Management</div>
        </div>
        <div className="glass-panel" style={{ padding: '40px 32px' }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
};
