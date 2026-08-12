import { AppRouter } from './routes/AppRoutes';
import { AppProviders } from './contexts/AppProviders';

export default function App() {
  return (
    <AppProviders>
      <AppRouter />
    </AppProviders>
  );
}
