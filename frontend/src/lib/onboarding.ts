const onboardingCompleteKey = 'tradeconnect.onboarding.complete';

export function hasCompletedOnboarding(): boolean {
  return window.localStorage.getItem(onboardingCompleteKey) === 'true';
}

export function completeOnboarding(): void {
  window.localStorage.setItem(onboardingCompleteKey, 'true');
}
