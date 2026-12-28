export const isClerkAuthEnabled =
  import.meta.env.VITE_AUTH_PROVIDER === 'clerk'
  && Boolean(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
