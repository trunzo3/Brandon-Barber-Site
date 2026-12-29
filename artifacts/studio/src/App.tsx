import Compare from "@/pages/compare";
import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Router as WouterRouter, Switch, useLocation } from 'wouter';
import { CapeProvider } from '@/components/cape';
import { ErrorBoundary, type ErrorFallbackProps } from '@/components/error-boundary';
import { useLocalSync } from '@/hooks/use-local-data';
import Barber from '@/pages/barber';
import { ChairPage, ClientPage } from '@/pages/consultation';
import DataPage from '@/pages/data';
import Landing from '@/pages/landing';
import NotFound from '@/pages/not-found';
import Saved from '@/pages/saved';

const queryClient = new QueryClient();

function StudioError({ resetError }: ErrorFallbackProps) {
  return (
    <main className="flex min-h-[100dvh] flex-col justify-end bg-ink p-5 text-ivory md:p-10">
      <h1 className="display max-w-[12ch] text-[clamp(3.25rem,9vw,8rem)]">Something slipped.</h1>
      <p className="mt-5 text-lg">Anything already saved in this browser is still there.</p>
      <button type="button" onClick={resetError} className="btn btn-ivory mt-7 self-start" data-testid="button-recover">Try again</button>
    </main>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location} FallbackComponent={StudioError}>{children}</ErrorBoundary>;
}

function Studio() {
  useLocalSync();
  return (
    <CapeProvider>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={Landing} />
          <Route path="/client" component={ClientPage} />
          <Route path="/saved" component={Saved} />
          <Route path="/data" component={DataPage} />
          <Route path="/barber" component={Barber} />
          <Route path="/barber/compare" component={Compare} />
          <Route path="/barber/book/:id" component={Barber} />
          <Route path="/barber/chair" component={ChairPage} />
          <Route path="/barber/chair/:id" component={ChairPage} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </CapeProvider>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Studio />
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
