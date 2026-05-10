import { MainLayout } from './components/layout/MainLayout';
import { WelcomeHero } from './components/views/WelcomeHero';
import { WorkspaceGrid } from './components/views/WorkspaceGrid';
import { useLearningStore } from './store/useLearningStore';
import { useAuthStore } from './store/useAuthStore';
import { AuthScreen } from './components/auth/AuthScreen';

function App() {
  const currentTopic = useLearningStore(state => state.currentTopic);
  const user = useAuthStore(state => state.user);

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <MainLayout>
      {currentTopic ? <WorkspaceGrid /> : <WelcomeHero />}
    </MainLayout>
  );
}

export default App;