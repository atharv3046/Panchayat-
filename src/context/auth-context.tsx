import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  DEMO_ACCOUNTS,
  DEMO_SOCIETY,
  type Society,
  type UserProfile,
} from '@/types/database';

WebBrowser.maybeCompleteAuthSession();

const ONBOARDING_KEY = 'panchayat.onboardingDone';
const DEMO_SESSION_KEY = 'panchayat.demoUser';

interface AuthResult {
  error?: string;
}

interface AuthContextValue {
  isReady: boolean;
  onboardingDone: boolean;
  profile: UserProfile | null;
  society: Society | null;
  isDemoMode: boolean;
  completeOnboarding: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signUpWithEmail: (fullName: string, email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signInDemo: (email: string, password: string) => Promise<AuthResult>;
  joinSociety: (inviteCode: string, flatNumber: string) => Promise<AuthResult>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [society, setSociety] = useState<Society | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const loadSupabaseProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) {
      setProfile(null);
      setSociety(null);
      return;
    }

    const userProfile = data as UserProfile;
    setProfile(userProfile);

    if (userProfile.society_id) {
      const { data: societyData } = await supabase
        .from('societies')
        .select('*')
        .eq('id', userProfile.society_id)
        .single();
      setSociety((societyData as Society | null) ?? null);
    } else {
      setSociety(null);
    }
  }, []);

  // Load initial onboarding flag and session
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const done = await AsyncStorage.getItem(ONBOARDING_KEY);
        if (active) setOnboardingDone(done === 'true');

        if (__DEV__) {
          const savedDemo = await AsyncStorage.getItem(DEMO_SESSION_KEY);
          if (savedDemo && active) {
            const parsed = JSON.parse(savedDemo) as UserProfile;
            setProfile(parsed);
            setSociety(parsed.society_id ? DEMO_SOCIETY : null);
            setIsDemoMode(true);
            return;
          }
        }

        if (isSupabaseConfigured) {
          const { data } = await supabase.auth.getSession();
          if (data.session?.user && active) {
            await loadSupabaseProfile(data.session.user.id);
          }
        }
      } catch {
        // Keep clean signed-out state if bootstrap fails
      } finally {
        if (active) setIsReady(true);
      }
    }

    bootstrap();

    if (!isSupabaseConfigured) {
      return () => {
        active = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setIsDemoMode(false);
        loadSupabaseProfile(session.user.id).catch(() => {});
      } else {
        setProfile((prev) => (isDemoMode ? prev : null));
        setSociety((prev) => (isDemoMode ? prev : null));
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [isDemoMode, loadSupabaseProfile]);

  const completeOnboarding = useCallback(async () => {
    setOnboardingDone(true);
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true').catch(() => {});
  }, []);

  const signInDemo = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!__DEV__) {
      return { error: 'DEMO_DISABLED' };
    }
    const cleanEmail = email.trim().toLowerCase();
    const match = DEMO_ACCOUNTS.find(
      (acct) => acct.email === cleanEmail && acct.password === password
    );
    if (!match) {
      return { error: 'INVALID_CREDENTIALS' };
    }

    const demoProfile: UserProfile = {
      id: match.role === 'staff' ? 'demo-staff-1' : `demo-${match.role}`,
      full_name: match.full_name,
      email: match.email,
      phone: null,
      society_id: DEMO_SOCIETY.id,
      flat_number: match.flat_number,
      role: match.role,
      approval_status: 'approved',
      preferred_language: 'en',
    };

    setProfile(demoProfile);
    setSociety(DEMO_SOCIETY);
    setIsDemoMode(true);
    await AsyncStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoProfile)).catch(() => {});
    return {};
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      // Allow dev demo accounts even before Supabase is configured
      if (__DEV__) {
        const cleanEmail = email.trim().toLowerCase();
        const isDemoMatch = DEMO_ACCOUNTS.some((a) => a.email === cleanEmail);
        if (isDemoMatch) {
          return signInDemo(email, password);
        }
      }

      if (!isSupabaseConfigured) {
        return { error: 'INVALID_CREDENTIALS' };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error || !data.user) {
        return { error: error?.message ?? 'INVALID_CREDENTIALS' };
      }

      setIsDemoMode(false);
      await loadSupabaseProfile(data.user.id);
      return {};
    },
    [loadSupabaseProfile, signInDemo]
  );

  const signUpWithEmail = useCallback(
    async (fullName: string, email: string, password: string): Promise<AuthResult> => {
      if (!isSupabaseConfigured) {
        if (__DEV__) {
          const fakeProfile: UserProfile = {
            id: `demo-new-${Date.now()}`,
            full_name: fullName.trim(),
            email: email.trim().toLowerCase(),
            phone: null,
            society_id: null,
            flat_number: null,
            role: 'resident',
            approval_status: 'none',
            preferred_language: 'en',
          };
          setProfile(fakeProfile);
          setSociety(null);
          setIsDemoMode(true);
          await AsyncStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(fakeProfile)).catch(() => {});
          return {};
        }
        return { error: 'NOT_CONFIGURED' };
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });

      if (error || !data.user) {
        return { error: error?.message ?? 'SIGNUP_FAILED' };
      }

      setIsDemoMode(false);
      await loadSupabaseProfile(data.user.id);
      return {};
    },
    [loadSupabaseProfile]
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    if (!isSupabaseConfigured) {
      return { error: 'GOOGLE_NOT_CONFIGURED' };
    }

    const redirectTo = Linking.createURL('auth/callback');
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo, skipBrowserRedirect: true },
    });

    if (error || !data.url) {
      return { error: error?.message ?? 'GOOGLE_FAILED' };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === 'success' && result.url) {
      const codeMatch = result.url.match(/[?&]code=([^&]+)/);
      if (codeMatch?.[1]) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(codeMatch[1]);
        if (exchangeError) {
          return { error: exchangeError.message };
        }
      }
    }
    return {};
  }, []);

  const joinSociety = useCallback(
    async (inviteCode: string, flatNumber: string): Promise<AuthResult> => {
      if (isDemoMode && profile) {
        const updated: UserProfile = {
          ...profile,
          society_id: DEMO_SOCIETY.id,
          flat_number: flatNumber.trim().toUpperCase(),
          role: 'resident',
          approval_status: 'pending',
        };
        setProfile(updated);
        setSociety(DEMO_SOCIETY);
        await AsyncStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(updated)).catch(() => {});
        return {};
      }

      const { data, error } = await supabase.rpc('join_society_by_code', {
        p_invite_code: inviteCode.trim().toUpperCase(),
        p_flat_number: flatNumber.trim().toUpperCase(),
      });

      if (error || !data) {
        return { error: error?.message ?? 'JOIN_FAILED' };
      }

      const updated = data as UserProfile;
      setProfile(updated);
      if (updated.society_id) {
        await loadSupabaseProfile(updated.id);
      }
      return {};
    },
    [isDemoMode, loadSupabaseProfile, profile]
  );

  const refreshProfile = useCallback(async () => {
    if (isDemoMode) {
      return;
    }
    if (isSupabaseConfigured && profile) {
      await loadSupabaseProfile(profile.id);
    }
  }, [isDemoMode, loadSupabaseProfile, profile]);

  const signOut = useCallback(async () => {
    if (isDemoMode) {
      await AsyncStorage.removeItem(DEMO_SESSION_KEY).catch(() => {});
    }
    if (isSupabaseConfigured) {
      await supabase.auth.signOut().catch(() => {});
    }
    setProfile(null);
    setSociety(null);
    setIsDemoMode(false);
  }, [isDemoMode]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      onboardingDone,
      profile,
      society,
      isDemoMode,
      completeOnboarding,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInDemo,
      joinSociety,
      refreshProfile,
      signOut,
    }),
    [
      isReady,
      onboardingDone,
      profile,
      society,
      isDemoMode,
      completeOnboarding,
      signInWithEmail,
      signUpWithEmail,
      signInWithGoogle,
      signInDemo,
      joinSociety,
      refreshProfile,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
