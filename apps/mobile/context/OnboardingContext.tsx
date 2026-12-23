import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { hasSetupReceipt } from '@promorang/shared';

type OnboardingContextValue = {
  completed: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  markCompleted: () => Promise<void>;
};

const OnboardingContext = createContext<OnboardingContextValue | undefined>(undefined);

const storageKey = (userId: string) => `@promorang_onboarding_complete:${userId}`;

export function OnboardingProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setCompleted(false);
      setLoading(false);
      return;
    }

    setLoading(true);setCompleted(false);
    try {
      const localComplete = await AsyncStorage.getItem(storageKey(user.id));
      if (localComplete === 'true') setCompleted(true);

      const { data, error } = await supabase
        .from('user_preferences')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error) {
        const serverComplete = hasSetupReceipt(data);
        setCompleted(serverComplete);
        if (serverComplete) await AsyncStorage.setItem(storageKey(user.id), 'true');
 else await AsyncStorage.removeItem(storageKey(user.id));
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const markCompleted = useCallback(async () => {
    if(!user)throw new Error('Sign in before completing setup.');
 const {data,error}=await supabase.from('user_preferences').select('user_id').eq('user_id',user.id).maybeSingle();
 if(error||!hasSetupReceipt(data))throw new Error('Account setup was not saved. Please retry.');
 await AsyncStorage.setItem(storageKey(user.id),'true');
    setCompleted(true);
    setLoading(false);
  }, [user]);

  return (
    <OnboardingContext.Provider value={{ completed, loading, refresh, markCompleted }}>
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error('useOnboarding must be used within OnboardingProvider');
  return context;
}
