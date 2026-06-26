import React, { useState } from 'react';
import { Card, Switch, Slider, Button, Divider, Space, Typography, notification, Row, Col, Tag } from 'antd';
import { SettingOutlined, BulbOutlined, BellOutlined, SafetyOutlined } from '@ant-design/icons';
import { useThemeMode } from '../contexts/ThemeContext';
import axios from 'axios';

const { Title, Text, Paragraph } = Typography;

export const Settings: React.FC = () => {
  const { themeMode, toggleTheme } = useThemeMode();
  const [simulatingCapture, setSimulatingCapture] = useState(false);

  const triggerMockLeadCapture = async () => {
    setSimulatingCapture(true);
    try {
      const mockLead = {
        name: `Automated Lead #${Math.round(Math.random() * 900) + 100}`,
        email: `lead.capture.${Date.now()}@externalwebsite.com`,
        phone: '+1 555-0144',
        company: 'AdWords Marketing Campaign',
        source: 'Campaign Ad Form',
        score: 85,
        notes: 'Lead automatically generated via landing page form click.',
      };

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/leads/capture`,
        mockLead
      );

      if (res.status === 201) {
        notification.success({
          message: '🔥 Automated Lead Captured!',
          description: `Lead "${mockLead.name}" has been registered. Score is ${mockLead.score} (Hot) -> Reassigned to Manager. Check notifications bell!`,
          duration: 7,
        });
      }
    } catch (err: any) {
      notification.error({
        message: 'Lead Capture Failed',
        description: err.response?.data?.message || 'Failed to connect to the public capture endpoint.',
      });
    } finally {
      setSimulatingCapture(false);
    }
  };

  // Settings State (Mock persistent config)
  const [scoringThresholds, setScoringThresholds] = useState<[number, number]>([30, 70]);
  const [notifyOnAssign, setNotifyOnAssign] = useState(true);
  const [notifyOnEscalate, setNotifyOnEscalate] = useState(true);
  const [notifyOnMention, setNotifyOnMention] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      notification.success({
        message: 'Settings saved successfully',
        description: 'System rules and preferences updated.',
      });
    }, 800);
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0, fontFamily: 'var(--font-heading)' }}>System Settings</Title>
        <Text type="secondary">Configure CRM triggers, communication channels, security, and aesthetics.</Text>
      </div>

      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* Theme Settings */}
        <Card className="glass-panel" title={<Space><BulbOutlined /> <span>Interface Options</span></Space>} bordered={false}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600 }}>Dark Mode Theme</div>
              <Text type="secondary" style={{ fontSize: 12 }}>Switch between a sleek dark layout or standard light layout.</Text>
            </div>
            <Switch
              checkedChildren="Dark"
              unCheckedChildren="Light"
              checked={themeMode === 'dark'}
              onChange={toggleTheme}
            />
          </div>
        </Card>

        {/* Lead Scoring Thresholds */}
        <Card className="glass-panel" title={<Space><SettingOutlined /> <span>Lead Scoring Escalation Rules</span></Space>} bordered={false}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Cold / Cool / Hot Thresholds</div>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 16 }}>
              Define the score boundary limits. Scores above the upper limit will trigger immediate re-assignment alerts.
            </Text>
            <Slider
              range
              min={0}
              max={100}
              value={scoringThresholds}
              onChange={(val) => setScoringThresholds(val as [number, number])}
              marks={{
                0: 'Cold (0)',
                [scoringThresholds[0]]: `Cool (${scoringThresholds[0]})`,
                [scoringThresholds[1]]: `Hot (${scoringThresholds[1]})`,
                100: 'Max (100)',
              }}
            />
          </div>
          <Divider />
          <Row gutter={16}>
            <Col span={8}>
              <Text type="secondary" style={{ fontSize: 12 }}>Cold leads category: </Text>
              <Tag style={{ display: 'block', textAlign: 'center', marginTop: 4 }}>0 to {scoringThresholds[0]}</Tag>
            </Col>
            <Col span={8}>
              <Text type="secondary" style={{ fontSize: 12 }}>Cool leads category: </Text>
              <Tag color="blue" style={{ display: 'block', textAlign: 'center', marginTop: 4 }}>{scoringThresholds[0] + 1} to {scoringThresholds[1]}</Tag>
            </Col>
            <Col span={8}>
              <Text type="secondary" style={{ fontSize: 12 }}>Hot leads category: </Text>
              <Tag color="red" style={{ display: 'block', textAlign: 'center', marginTop: 4 }}>{scoringThresholds[1] + 1} to 100</Tag>
            </Col>
          </Row>
        </Card>

        {/* Email & Communication Settings */}
        <Card className="glass-panel" title={<Space><BellOutlined /> <span>Notifications & Email Rules</span></Space>} bordered={false}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>Lead Assignment Emails</div>
                <Text type="secondary" style={{ fontSize: 12 }}>Notify agents instantly by email when a new lead is assigned.</Text>
              </div>
              <Switch checked={notifyOnAssign} onChange={setNotifyOnAssign} />
            </div>
            
            <Divider style={{ margin: 0 }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>Hot Lead Escalations</div>
                <Text type="secondary" style={{ fontSize: 12 }}>Send emergency emails and Socket notifications when a lead transitions to Hot.</Text>
              </div>
              <Switch checked={notifyOnEscalate} onChange={setNotifyOnEscalate} />
            </div>

            <Divider style={{ margin: 0 }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>Mentions Alerts</div>
                <Text type="secondary" style={{ fontSize: 12 }}>Trigger notifications when mentioned in discussions (@name).</Text>
              </div>
              <Switch checked={notifyOnMention} onChange={setNotifyOnMention} />
            </div>
          </Space>
        </Card>

        {/* Security Settings */}
        <Card className="glass-panel" title={<Space><SafetyOutlined /> <span>Security Controls</span></Space>} bordered={false}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600 }}>Two-Factor Authentication (MFA)</div>
              <Text type="secondary" style={{ fontSize: 12 }}>Require a secondary verification code during registration and login sessions.</Text>
            </div>
            <Switch checked={mfaEnabled} onChange={setMfaEnabled} />
          </div>
        </Card>

        {/* Automated Lead Capture Simulator */}
        <Card className="glass-panel" title={<Space><SafetyOutlined /> <span>Automated Lead Capture Simulator</span></Space>} bordered={false}>
          <Paragraph>
            This section demonstrates how LeadFlow CRM automatically captures leads from external sources (e.g., website landing pages, contact forms, or marketing campaigns).
          </Paragraph>
          
          <div style={{ background: 'var(--bg-tertiary)', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
            <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>Integrate with HTML Web Forms:</div>
            <Text type="secondary" style={{ fontSize: 11, display: 'block', marginBottom: 12 }}>
              To capture leads automatically from your website, simply point your HTML form action to this public API endpoint:
            </Text>
            <pre style={{ margin: 0, padding: 8, background: 'var(--bg-primary)', borderRadius: '4px', fontSize: '11px', overflowX: 'auto', color: 'var(--text-secondary)' }}>
{`<form action="http://localhost:5000/api/leads/capture" method="POST">
  <input type="text" name="name" placeholder="Lead Name" required />
  <input type="email" name="email" placeholder="Email" required />
  <input type="text" name="company" placeholder="Company Name" />
  <input type="text" name="source" value="Website landing page" hidden />
  <input type="number" name="score" value="85" hidden /> <!-- Auto reassigns if Hot -->
  <button type="submit">Submit</button>
</form>`}
            </pre>
          </div>

          <Button
            type="dashed"
            block
            loading={simulatingCapture}
            onClick={triggerMockLeadCapture}
            icon={<SettingOutlined />}
            style={{ borderRadius: '6px', height: '40px' }}
          >
            Simulate External Lead Submission (Sends Hot Lead)
          </Button>
        </Card>

        {/* Action Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <Button type="primary" loading={saving} onClick={handleSave} size="large" style={{ borderRadius: '6px' }}>
            Save Configuration
          </Button>
        </div>
      </Space>
    </div>
  );
};
export default Settings;
