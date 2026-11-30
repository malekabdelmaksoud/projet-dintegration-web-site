import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { Store } from '../store.service';
import { Offer } from '../models';

const emptyOffer = () => ({ title: '', description: '', deadline: '', companyId: '' });

@Component({
  selector: 'app-offers',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="panel">
      <h2>Publier une offre</h2>
      <form ngNativeValidate (ngSubmit)="add()">
        <input name="title" placeholder="Titre de l'offre" required [(ngModel)]="offer.title">
        <select name="companyId" required [(ngModel)]="offer.companyId">
          <option value="">Choisir une entreprise</option>
          @for (c of store.companies(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
        </select>
        <input name="deadline" type="date" [(ngModel)]="offer.deadline">
        <textarea name="description" placeholder="Description" [(ngModel)]="offer.description"></textarea>
        <button class="primary">+ Ajouter l'offre</button>
      </form>
    </section>

    <div class="toolbar">
      <input name="q" placeholder="Rechercher (titre, description, entreprise)…" [(ngModel)]="filters.q">
      <select name="fc" [(ngModel)]="filters.companyId">
        <option value="">Toutes les entreprises</option>
        @for (c of store.companies(); track c.id) { <option [value]="c.id">{{ c.name }}</option> }
      </select>
      <select name="fs" [(ngModel)]="filters.status">
        <option value="">Tous les statuts</option>
        <option value="OUVERTE">Ouvertes</option>
        <option value="FERMEE">Fermées</option>
      </select>
    </div>

    <div class="cards">
      @for (o of visible(); track o.id) {
        <article class="item">
          <span [class]="o.status === 'OUVERTE' ? 'tag ok' : 'tag bad'">{{ o.status }}</span>
          <h3>{{ o.title }}</h3>
          <p>{{ o.description }}</p>
          <small>{{ o.company.name }} · Date limite : {{ o.deadline || 'Non définie' }}</small>
          <div class="btn-row">
            @if (o.status === 'OUVERTE') { <button class="outline" (click)="apply(o)">Postuler</button> }
            <button class="outline" (click)="toggle(o)">{{ o.status === 'OUVERTE' ? 'Fermer' : 'Rouvrir' }}</button>
          </div>
        </article>
      } @empty {
        <p class="muted">Aucune offre ne correspond.</p>
      }
    </div>
  `,
})
export class OffersComponent {
  readonly store = inject(Store);
  private readonly api = inject(ApiService);

  offer = emptyOffer();
  filters = { q: '', companyId: '', status: '' };

  visible(): Offer[] {
    const q = this.filters.q.trim().toLowerCase();
    return this.store.offers().filter((o) => {
      const text = !q || [o.title, o.description, o.company?.name].some((v) => v?.toLowerCase().includes(q));
      const company = !this.filters.companyId || String(o.company?.id) === this.filters.companyId;
      const status = !this.filters.status || o.status === this.filters.status;
      return text && company && status;
    });
  }

  add() {
    this.store.run(
      () => this.api.post('/offers', { ...this.offer, deadline: this.offer.deadline || null }),
      () => (this.offer = emptyOffer()),
    );
  }

  toggle(o: Offer) {
    this.store.run(() => this.api.patch(`/offers/${o.id}/status`, { status: o.status === 'OUVERTE' ? 'FERMEE' : 'OUVERTE' }));
  }

  apply(o: Offer) {
    this.store.preselectedOfferId.set(String(o.id));
    this.store.tab.set('applications');
  }
}
