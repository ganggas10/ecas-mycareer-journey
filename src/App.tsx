import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/AuthContext";
import { ThemeProvider } from "@/hooks/ThemeContext";
import { SeasonalProvider } from "@/hooks/SeasonalContext";
import { SeasonalEffectsOverlay } from "@/components/seasonal/SeasonalEffectsOverlay";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { AppRoutes } from "@/routes/AppRoutes";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <SeasonalProvider>
              <BrowserRouter>
                <SeasonalEffectsOverlay />
                <AppRoutes />
              </BrowserRouter>
            </SeasonalProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
