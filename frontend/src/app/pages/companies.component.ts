import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { Store } from '../store.service';

const emptyCompany = () => ({ name: '', address: '', sector: '', email: '', phone: '' });

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="panel">
      <h2>Ajouter une entreprise</h2>
      <form ngNativeValidate (ngSubmit)="add()">
        <input name="name" placeholder="Nom de l'entreprise" required [(ngModel)]="company.name">
        <input name="address" placeholder="Adresse" [(ngModel)]="company.address">
        <input name="sector" placeholder="Secteur" [(ngModel)]="company.sector">
        <input name="email" placeholder="Email" [(ngModel)]="company.email">
        <input name="phone" placeholder="Téléphone" [(ngModel)]="company.phone">
        <button class="primary">+ Enregistrer</button>
      </form>
    </section>

    <div class="cards">
      @for (c of store.companies(); track c.id) {
        <article class="item">
          <h3>{{ c.name }}</h3>
          <p>{{ c.sector }} · {{ c.address }}</p>
          <small>{{ c.email }} {{ c.phone }}</small>
        </article>
      }
    </div>
  `,
})
export class CompaniesComponent {
  readonly store = inject(Store);
  private readonly api = inject(ApiService);
  company = emptyCompany();

  add() {
    this.store.run(() => this.api.post('/companies', this.company), () => (this.company = emptyCompany()));
  }
}
