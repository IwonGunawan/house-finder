import { PageContainer } from '../components/ui/page-container';
import { HealthStatus } from './health-status';

export default function Index() {
  return (
    <PageContainer>
      <h1 className="text-2xl font-bold sm:text-3xl">Personal House Finder</h1>
      <p className="mt-2 text-gray-600 dark:text-gray-300">
        Pemantau listing sewa rumah untuk penggunaan pribadi.
      </p>
      <p className="mt-6">
        <HealthStatus />
      </p>
    </PageContainer>
  );
}
