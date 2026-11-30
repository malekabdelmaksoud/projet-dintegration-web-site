import { Injectable, inject, signal } from '@angular/core';
import { ApiService, errorMessage } from './api.service';
import { Application, Company, Internship, Offer } from './models';

export type Tab = 'dashboard' | 'offers' | 'applications' | 'internships' | 'companies';

/** État partagé de l'application (données chargées depuis l'API). */
@Injectable({ providedIn: 'root' })
export class Store {
  private readonly api = inject(ApiService);

  readonly tab = signal<Tab>('dashboard');
  readonly offers = signal<Offer[]>([]);
  readonly companies = signal<Company[]>([]);
  readonly applications = signal<Application[]>([]);
  readonly internships = signal<Internship[]>([]);
  readonly error = signal('');
  /** Incrémenté à chaque rechargement, pour rafraîchir le tableau de bord. */
  readonly version = signal(0);
  readonly selectedInternshipId = signal<number | null>(null);
  readonly preselectedOfferId = signal('');

  async load() {
    try {
      const [offers, companies, applications, internships] = await Promise.all([
        this.api.get<Offer[]>('/offers'),
        this.api.get<Company[]>('/companies'),
        this.api.get<Application[]>('/applications'),
        this.api.get<Internship[]>('/internships'),
      ]);
      this.offers.set(offers);
      this.companies.set(companies);
      this.applications.set(applications);
      this.internships.set(internships);
      this.version.update((v) => v + 1);
      this.error.set('');
    } catch {
      this.error.set("Impossible de contacter le backend. Vérifiez que l'API est démarrée et accessible.");
    }
  }

  /** Exécute une action, recharge les données, puis appelle `after` en cas de succès. */
  async run(action: () => Promise<unknown>, after?: () => void) {
    try {
      await action();
      await this.load();
      after?.();
    } catch (e) {
      this.error.set(errorMessage(e));
    }
  }
}
