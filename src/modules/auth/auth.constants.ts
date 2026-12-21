// interface
export type AuthVariant = "sign-in" | "sign-up" | "forgot-password" | "reset-password" | "two-factor";

// constant
export const AUTH_COPY: Record<AuthVariant | "invite", { title: string; subtitle: string }> = {
  "sign-in": { title: "Welcome back", subtitle: "Sign in to your personal account" },
  "sign-up": { title: "Creating an account", subtitle: "Choose an account type and sign up" },
  invite: { title: "Joining the team", subtitle: "Sign up with the email the invitation was sent to" },
  "forgot-password": { title: "Password recovery", subtitle: "Enter your email and we will send a link to set a new password" },
  "reset-password": { title: "New password", subtitle: "At least 10 characters" },
  "two-factor": { title: "Sign-in confirmation", subtitle: "Enter the 6-digit code from Google Authenticator or another app" },
};
