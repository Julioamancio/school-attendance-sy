import { ErrorBoundary } from "./components/common/ErrorBoundary";

export const ErrorFallback = ({ error, resetErrorBoundary }) => {
  // When encountering an error in the development mode, rethrow it and don't display the boundary.
  // The parent UI will take care of showing a more helpful dialog.
  if (import.meta.env.DEV) throw error;

  // Use our enhanced error boundary component
  return <ErrorBoundary />;
};