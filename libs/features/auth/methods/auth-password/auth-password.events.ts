export type AuthPasswordSignedUpEvent = {
  userId: string;
  email: string;
};

declare module '@/shared/event-emitter' {
  interface EventMap {
    'auth-password.signed-up': AuthPasswordSignedUpEvent;
  }
}
