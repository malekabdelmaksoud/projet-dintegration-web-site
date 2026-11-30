import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { ApiService, errorMessage } from '../api.service';
import { Store } from '../store.service';
import { APPLICATION_LABELS, INTERNSHIP_LABELS, Stats } from '../models';

@Component({
  selector: 'app-bars',
  standalone: true,
  template: `
    @for (e of entries(); track e[0]) {
      <div class="bar-row">
        <span>{{ label(e[0]) }}</span>
        <div class="bar-track"><div class="bar-fill" [style.width.%]="pct(e[1])"></div></div>
        <b>{{ e[1] }}</b>
      </div>
    }
  `,
})
export class BarsComponent {
  readonly data = input.required<Record<string, number>>();
  readonly labels = input<Record<string, string>>({});
  readonly entries = computed(() => Object.entries(this.data()));
  private readonly max = computed(() => Math.max(1, ...this.entries().map((e) => e[1])));

  pct(value: number) { return (value / this.max()) * 100; }
  label(key: string) { return this.labels()[key] ?? key; }
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [BarsComponent],
  template: `
    @if (stats(); as s) {
      <div class="stat-grid">
        <div class="stat"><small>Entreprises</small><strong>{{ s.totals.companies }}</strong></div>
        <div class="stat"><small>Offres</small><strong>{{ s.totals.offers }}</strong></div>
        <div class="stat"><small>Candidatures</small><strong>{{ s.totals.applications }}</strong></div>
        <div class="stat"><small>Stages</small><strong>{{ s.totals.internships }}</strong></div>
        <div class="stat">
          <small>Note moyenne</small>
          <strong>{{ s.averageGrade ?? '—' }}@if (s.averageGrade !== null) {<span class="muted"> /20</span>}</strong>
        </div>
      </div>

      <div class="two-cols">
        <section class="panel"><h2>Stages par statut</h2><app-bars [data]="s.internshipsByStatus" [labels]="internshipLabels" /></section>
        <section class="panel"><h2>Candidatures par statut</h2><app-bars [data]="s.applicationsByStatus" [labels]="applicationLabels" /></section>
      </div>

      <section class="panel">
        <div class="panel-head">
          <h2>Stages par entreprise</h2>
          <a class="btn" [href]="api.base + '/stats/export.csv'">⬇ Exporter (Excel / CSV)</a>
        </div>
        @if (s.internshipsByCompany.length === 0) {
          <p class="muted">Aucun stage pour le moment.</p>
        } @else {
          <app-bars [data]="companyBars()" />
        }
      </section>
    } @else {
      <section class="panel">Chargement…</section>
    }
  `,
})
export class DashboardComponent {
  readonly api = inject(ApiService);
  private readonly store = inject(Store);

  readonly stats = signal<Stats | null>(null);
  readonly internshipLabels = INTERNSHIP_LABELS;
  readonly applicationLabels = APPLICATION_LABELS;
  readonly companyBars = computed<Record<string, number>>(() =>
    Object.fromEntries((this.stats()?.internshipsByCompany ?? []).map((c) => [c.company, c.count])));

  constructor() {
    effect(() => {
      this.store.version();
      this.api.get<Stats>('/stats').then((s) => this.stats.set(s)).catch((e) => this.store.error.set(errorMessage(e)));
    });
  }
}
