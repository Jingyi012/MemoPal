import "../components/portal.css";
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
      const authenticatedUser = typeof values === 'string'
        ? await loginGoogleAdmin(values)
        : await login(values.email, values.password);
      const state = location.state as { returnTo?: unknown } | null;
      navigate(getPostLoginDestination(state?.returnTo, authenticatedUser), { replace: true });
    } catch {
      setError(typeof values === 'string'
        ? 'Google sign-in failed. Use an existing admin account or sign in with your password.'
        : 'Login failed. Check credentials.');
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  return (
    <Flex
      align='center'
      justify='center'
      className='portal-auth'
    >
      <Card className='portal-auth-card'>
        <div className='portal-auth-mark'><BookOutlined /></div>
        <div className='portal-eyebrow'>MemoPal workspace</div>
        <Typography.Title level={3} style={{ marginBottom: 4 }}>
          Welcome back
        </Typography.Title>
        <Typography.Text type='secondary'>Sign in to open your learning workspace. Platform administration is available to admin accounts.</Typography.Text>

        <Form<LoginFormValues>
          form={form}
          layout='vertical'
          onFinish={onSubmit}
          style={{ marginTop: 20 }}
          initialValues={{ email: '', password: '' }}
        >
          <Form.Item
            name='email'
            label='Email'
            rules={[
              { required: true, message: 'Email is required.' },
              { type: 'email', message: 'Please enter a valid email address.' },
            ]}
          >
            <Input
              size='large'
              prefix={<UserOutlined />}
              placeholder='admin@memopal.local'
              autoComplete='email'
            />
          </Form.Item>

          <Form.Item
            name='password'
            label='Password'
            rules={[{ required: true, message: 'Password is required.' }]}
          >
            <Input.Password
              size='large'
              prefix={<LockOutlined />}
              placeholder='Enter password'
              autoComplete='current-password'
            />
          </Form.Item>

          {error ? <Alert type='error' showIcon message={error} style={{ marginBottom: 16 }} /> : null}

          <Form.Item style={{ marginBottom: 0 }}>
            <Button type='primary' htmlType='submit' size='large' block loading={loading}>
              Sign in
            </Button>
          </Form.Item>
        </Form>
        <GoogleAdminButton disabled={loading} onCredential={onSubmit} />
      </Card>
    </Flex>
  );
}
