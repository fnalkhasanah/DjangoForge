import { DjangoForgeIcon } from '@/components/icons';
import { MainPanel } from '@/components/django-forge/main-panel';

export default function Home() {
  return (
    <div className="container mx-auto px-4 py-8">
      <header className="flex items-center gap-4 mb-8">
        <DjangoForgeIcon className="h-12 w-12 text-primary" />
        <div>
          <h1 className="text-4xl font-headline font-bold text-primary">
            DjangoForge
          </h1>
          <p className="text-muted-foreground">
            Generate Django model, serializer, API, view, and template CRUD
            operations with ease.
          </p>
        </div>
      </header>
      <main>
        <MainPanel />
      </main>
      <footer className="text-center mt-12 text-sm text-muted-foreground">
        <p>
          Built with Next.js, Tailwind CSS, and Genkit. A developer utility by
          Firebase Studio.
        </p>
      </footer>
    </div>
  );
}
