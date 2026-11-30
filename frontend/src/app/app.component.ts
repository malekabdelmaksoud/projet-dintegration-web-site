import { Component, OnInit, computed, inject } from '@angular/core';
import { Store, Tab } from './store.service';
import { DashboardComponent } from './pages/dashboard.component';
import { OffersComponent } from './pages/offers.component';
import { ApplicationsComponent } from './pages/applications.component';
import { InternshipsComponent } from './pages/internships.component';
import { CompaniesComponent } from './pages/companies.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DashboardComponent, OffersComponent, ApplicationsComponent, InternshipsComponent, CompaniesComponent],
  template: `
    <div class="shell">
      <aside>
        <div class="brand"><span class="logo">🎓</span><span>SGS<span class="muted"> ISET</span></span></div>
        <p class="side-label">ESPACE DE GESTION</p>
        @for (t of tabs; track t.id) {
          <button class="nav" [class.active]="store.tab() === t.id" (click)="store.tab.set(t.id)">{{ t.label }}</button>
        }
        <div class="side-foot">Système de Gestion des Stages<br>Version 1.2 · Angular</div>
      </aside>

      <main>
        <header>
          <div><small>PLATEFORME UNIVERSITAIRE</small><h1>{{ title() }}</h1></div>
          <button class="refresh" (click)="store.load()">↻ Actualiser</button>
        </header>

        @if (store.error()) { <div class="alert">{{ store.error() }}</div> }

        @switch (store.tab()) {
          @case ('dashboard') { <app-dashboard /> }
          @case ('offers') { <app-offers /> }
          @case ('applications') { <app-applications /> }
          @case ('internships') { <app-internships /> }
          @case ('companies') { <app-companies /> }
        }
      </main>
    </div>
  `,
})
export class AppComponent implements OnInit {
  readonly store = inject(Store);

  readonly tabs: { id: Tab; label: string }[] = [
    { id: 'dashboard', label: 'Tableau de bord' },
    { id: 'offers', label: 'Offres de stage' },
    { id: 'applications', label: 'Candidatures' },
    { id: 'internships', label: 'Suivi des stages' },
    { id: 'companies', label: 'Entreprises' },
  ];

  readonly title = computed(() => this.tabs.find((t) => t.id === this.store.tab())?.label ?? '');

  ngOnInit() { this.store.load(); }
}
