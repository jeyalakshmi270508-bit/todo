import GoalGetterClient from '@/components/goal-getter';

export default function Home() {
  return (
    <main className="flex min-h-dvh w-full flex-col items-center bg-background px-4 pt-12 sm:px-6 sm:pt-20 lg:px-8">
      <div className="w-full max-w-2xl">
        <GoalGetterClient />
      </div>
    </main>
  );
}
