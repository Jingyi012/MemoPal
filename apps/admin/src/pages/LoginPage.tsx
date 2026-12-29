import { useAdminLanguage } from '../i18n/adminLanguage';
import { loginFailure } from '../auth/loginFailure';
import '../components/portal.css';
import { BookOutlined, LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Flex, Form, Input, Typography } from 'antd';
import { GoogleAdminButton } from '../auth/GoogleAdminButton';
import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getPostLoginDestination } from '../auth/postLoginDestination';

type LoginFormValues = {
  email: string;
  password: string;
};

export default function LoginPage() {
  const { login, loginGoogleAdmin } = useAuth();
  const { language, setLanguage } = useAdminLanguage();
  const zh = language === 'zh-Hans';
  const navigate = useNavigate();
  const location = useLocation();
  const [form] = Form.useForm<LoginFormValues>();

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const busy = useRef(false);
  const onSubmit = async (values: LoginFormValues | string) => {
    if (busy.current) return;
    busy.current = true;
    setError('');
    setLoading(true);
    try {
      const authenticatedUser =
        typeof values === 'string'
          ? await loginGoogleAdmin(values)
          : await login(values.email, values.password);
      const state = location.state as { returnTo?: unknown } | null;
      navigate(getPostLoginDestination(state?.returnTo, authenticatedUser), { replace: true });
    } catch (cause) {
      setError(loginFailure(cause, typeof values === 'string', zh));
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  return (
    <Flex align="center" justify="center" className="portal-auth">
      <Card className="portal-auth-card">
        <Button
          type="link"
          disabled={loading}
          style={{ float: 'right' }}
          onClick={() => {
            setError('');
            form.setFields([
              { name: 'email', errors: [] },
              { name: 'password', errors: [] },
            ]);
            setLanguage(zh ? 'en' : 'zh-Hans');
          }}
        >
          {zh ? 'English' : '简体中文'}
        </Button>
        <div className="portal-auth-mark">
          <BookOutlined />
        </div>
        <div className="portal-eyebrow">{zh ? 'MemoPal 工作区' : 'MemoPal workspace'}</div>
        <Typography.Title level={3} style={{ marginBottom: 4 }}>
          {zh ? '欢迎回来' : 'Welcome back'}
        </Typography.Title>
        <Typography.Text type="secondary">
          {zh
            ? '登录后进入学习工作区。平台管理功能仅向管理员开放。'
            : 'Sign in to open your learning workspace. Platform administration is available to admin accounts.'}
        </Typography.Text>

        <Form<LoginFormValues>
          form={form}
          layout="vertical"
          onFinish={onSubmit}
          style={{ marginTop: 20 }}
          initialValues={{ email: '', password: '' }}
        >
          <Form.Item
            name="email"
            label={zh ? '邮箱' : 'Email'}
            rules={[
              { required: true, message: zh ? '请输入邮箱。' : 'Email is required.' },
              {
                type: 'email',
                message: zh ? '请输入有效的邮箱地址。' : 'Please enter a valid email address.',
              },
            ]}
          >
            <Input
              size="large"
              prefix={<UserOutlined />}
              placeholder="admin@memopal.local"
              autoComplete="email"
            />
          </Form.Item>

          <Form.Item
            name="password"
            label={zh ? '密码' : 'Password'}
            rules={[{ required: true, message: zh ? '请输入密码。' : 'Password is required.' }]}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined />}
              placeholder={zh ? '请输入密码' : 'Enter password'}
              autoComplete="current-password"
            />
          </Form.Item>

          {error ? <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} /> : null}

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" size="large" block loading={loading}>
              {zh ? '登录' : 'Sign in'}{' '}
            </Button>
          </Form.Item>
        </Form>
        <GoogleAdminButton disabled={loading} onCredential={onSubmit} />
      </Card>
    </Flex>
  );
}
