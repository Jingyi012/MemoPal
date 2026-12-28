import { mobileImages } from '@/core/appImages';
import { AuthIntro } from '../components/AuthIntro';
import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appTextStyles, fontFamilies} from '@/theme/designSystem';
import { AuthLayout } from '../components/AuthLayout';
import { AuthField } from '../components/AuthField';
import { authApi } from '@/features/auth/api/auth';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useAuth } from '@/contexts/AuthProvider';
import { getFacebookAccessToken, getGoogleIdToken, isFacebookLoginConfigured, isGoogleLoginConfigured } from '@/features/auth/services/socialAuth.service';
import { LoginMethods } from '@/features/auth/types/auth';
import Ionicons from '@/core/icons/ionicons';
import { Image } from 'expo-image';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getSafeAuthReturnTo } from '@/features/auth/utils/safeAuthReturnTo';
import { getApiErrorMessage } from '@/core/api/apiClient';

const DEFAULT_LOGIN_METHODS: LoginMethods = {
  emailPassword: true,
  google: true,
  facebook: false,
};

export const LoginScreen: React.FC = () => {
  const router = useRouter();
  const { returnTo: returnToParam } = useLocalSearchParams<{ returnTo?: string | string[] }>();
  const returnTo = getSafeAuthReturnTo(Array.isArray(returnToParam) ? returnToParam[0] : returnToParam);
  const continueAfterLogin = () => router.replace((returnTo ?? '/') as Href);
  const { t } = useTranslation('auth');
  const { login, loginWithGoogle, loginWithFacebook } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginMethods, setLoginMethods] = useState<LoginMethods>(DEFAULT_LOGIN_METHODS);

  useEffect(() => {
    let isMounted = true;

    const loadLoginMethods = async () => {
      try {
        const methods = await authApi.getLoginMethods();
        if (isMounted) {
          setLoginMethods(methods);
        }
      } catch {
        if (isMounted) {
          setLoginMethods(DEFAULT_LOGIN_METHODS);
        }
      }
    };

    void loadLoginMethods();

    return () => {
      isMounted = false;
    };
  }, []);

  const canSubmit = email.includes('@') && password.length >= 6;
  const emailPasswordEnabled = loginMethods.emailPassword;
  const googleEnabledByBackend = loginMethods.google;
  const facebookEnabledByBackend = loginMethods.facebook;
  const googleSupportedInBuild = isGoogleLoginConfigured();
  const facebookConfigured = isFacebookLoginConfigured();
  const hasEnabledMethod =
    emailPasswordEnabled || googleEnabledByBackend || facebookEnabledByBackend;

  const handleLogin = async () => {
    if (!canSubmit || isSubmitting || !emailPasswordEnabled) return;

    try {
      setIsSubmitting(true);
      await login({ email: email.trim(), password });
      continueAfterLogin();
    } catch (error: unknown) {
      Toast.show({
        type: 'error',
        text1: t('loginFailed'),
        text2: getApiErrorMessage(error, t('tryAgain')),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout terms={t('terms')}>
        <AuthIntro title={t('welcome')} description={t('signInDescription')} />

        {!hasEnabledMethod && (
          <Text className="mb-4 text-center text-accent-berry" style={appTextStyles.figmaLabel}>
            {t('loginUnavailable')}
          </Text>
        )}

        {emailPasswordEnabled && (
          <>
            <View className="mb-5 w-full gap-3">
              <AuthField
                value={email}
                onChangeText={setEmail}
                label={t('email')}
                placeholder={t('email')}
                keyboardType="email-address"
                autoComplete="email"
                autoCorrect={false}
                autoCapitalize="none"
              />
              <AuthField
                value={password}
                onChangeText={setPassword}
                label={t('password')}
                placeholder={t('password')}
                autoComplete="current-password"
                secureTextEntry
              />
            </View>

            <AnimatedPressable
              containerStyle={{ alignSelf: 'stretch' }}
              onPress={handleLogin}
              disabled={!canSubmit || isSubmitting}
              className={`mb-5 h-14 w-full flex-row items-center justify-center rounded-2xl px-12 ${!canSubmit || isSubmitting ? 'bg-line' : 'bg-primary'}`}
              style={
                !canSubmit || isSubmitting
                  ? undefined
                  : { boxShadow: '0px 4px 0px rgba(105, 80, 204, 0.28)' }
              }>
              <Text
                className={`${!canSubmit || isSubmitting ? 'text-ink-soft' : 'text-white'}`}
                style={appTextStyles.buttonLabel}>
                {isSubmitting ? t('signingIn') : t('signIn')}
              </Text>
            </AnimatedPressable>
          </>
        )}

        {emailPasswordEnabled && (googleEnabledByBackend || facebookEnabledByBackend) && (
          <View className="mb-4 w-full flex-row items-center gap-3">
            <View className="h-px flex-1 bg-line" />
            <Text className="text-ink-soft" style={[appTextStyles.figmaCaption, { fontFamily: fontFamilies.bodySemibold }]}>{t('orContinueWith')}</Text>
            <View className="h-px flex-1 bg-line" />
          </View>
        )}

        {googleEnabledByBackend && (
          <AnimatedPressable
              containerStyle={{ alignSelf: 'stretch' }}
            onPress={async () => {
              if (!googleSupportedInBuild) {
                Toast.show({
                  type: 'info',
                  text1: t('googleUnavailable'),
                  text2: t('googleConfig'),
                });
                return;
              }
              try {
                setIsSubmitting(true);
                const idToken = await getGoogleIdToken();
                await loginWithGoogle(idToken);
                continueAfterLogin();
              } catch (error: unknown) {
                Toast.show({
                  type: 'error',
                  text1: t('loginFailed'),
                  text2: getApiErrorMessage(error, t('tryAgain')),
                });
              } finally {
                setIsSubmitting(false);
              }
            }}
            disabled={isSubmitting}
            className="mb-2 w-full flex-row items-center justify-center gap-3 rounded-2xl border-2 border-line bg-surface px-6 py-4">
            <Image
              source={mobileImages.google}
              style={{ width: 18, height: 18 }}
              contentFit="contain"
            />
            <Text className="text-ink" style={{ fontFamily: fontFamilies.bodySemibold }}>{t('continueGoogle')}</Text>
          </AnimatedPressable>
        )}

        {facebookEnabledByBackend && (
          <AnimatedPressable
              containerStyle={{ alignSelf: 'stretch' }}
            onPress={async () => {
              if (!facebookConfigured) {
                Toast.show({
                  type: 'info',
                  text1: 'Facebook sign-in unavailable',
                  text2: 'Set EXPO_PUBLIC_FACEBOOK_OAUTH_URL in your app environment.',
                });
                return;
              }
              try {
                setIsSubmitting(true);
                const token = await getFacebookAccessToken();
                await loginWithFacebook(token);
                continueAfterLogin();
              } catch (error: unknown) {
                Toast.show({
                  type: 'error',
                  text1: 'Facebook login failed',
                  text2: getApiErrorMessage(error, 'Please try again.'),
                });
              } finally {
                setIsSubmitting(false);
              }
            }}
            disabled={isSubmitting}
            className="mb-3 w-full flex-row items-center justify-center gap-3 rounded-2xl border-2 border-line bg-surface px-6 py-4">
            <Ionicons name="logo-facebook" size={appIconSizes.large} color="#1877F2" />
            <Text className="text-ink" style={{ fontFamily: fontFamilies.bodySemibold }}>{t('continueFacebook')}</Text>
          </AnimatedPressable>
        )}

        <AnimatedPressable onPress={() => router.push({ pathname: '/register', params: returnTo ? { returnTo } : {} })} className="min-h-11 items-center justify-center">
          <Text className="text-primary-active">{t('noAccount')}</Text>
        </AnimatedPressable>
    </AuthLayout>
  );
};
