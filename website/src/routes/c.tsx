import { createFileRoute, redirect } from "@tanstack/react-router";

// The approved direction used to live at /c during the design review.
export const Route = createFileRoute("/c")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
