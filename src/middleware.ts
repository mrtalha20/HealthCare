export { default } from "next-auth/middleware";

// Centralizing the auth gate here means no protected page can ever
// "forget" to check the session — a common source of accidental data
// leaks in apps that check auth ad-hoc per page.
export const config = {
  matcher: [
    "/dashboard/:path*",
    "/log-metric/:path*",
    "/history/:path*",
    "/caregiver-dashboard/:path*",
    "/alerts/:path*",
    "/onboarding/:path*",
    "/settings/:path*",
  ],
};
