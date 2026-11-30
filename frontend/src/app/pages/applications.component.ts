import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { Store } from '../store.service';
import { Application, Internship } from '../models';

const emptyApplication = () => ({ studentName: '', studentEmail: '', subject: '', startDate: '', endDate: '', offerId: '' });

@Component({
  selector: 'app-applications',
  standalone: true,
  imports: [FormsModule],
  template: `
    <section class="panel">
      <h2>Soumettre une candidature</h2>
      <form ngNativeValidate (ngSubmit)="submit()">
        <input name="studentName" placeholder="Nom complet" required [(ngModel)]="form.studentName">
        <input name="studentEmail" type="email" placeholder="Email étudiant" required [(ngModel)]="form.studentEmail">
        <select name="offerId" required [(ngModel)]="form.offerId">
          <option value="">Offre choisie</option>
          @for (o of openOffers(); track o.id) { <option [value]="o.id">{{ o.title }}</option> }
        </select>
        <input name="subject" placeholder="Sujet / domaine" required [(ngModel)]="form.subject">
        <label>Date début<input name="startDate" type="date" required [(ngModel)]="form.startDate"></label>
        <label>Date fin<input name="endDate" type="date" required [(ngModel)]="form.endDate"></label>
        <button class="primary">+ Soumettre</button>
      </form>
    </section>

    <section class="panel">
      <h2>Suivi et traitement ({{ store.applications().length }})</h2>
      @for (a of store.applications(); track a.id) {
        @let stage = internshipFor(a);
        <div class="application">
          <div>
            <b>{{ a.studentName }}</b>
            <small>{{ a.offer.title }} · {{ a.subject }}</small>
            <span class="tag">{{ a.status }}</span>
            @if (a.comment) { <p>{{ a.comment }}</p> }
          </div>
          <div class="actions">
            <button (click)="decide(a, 'ACCEPTEE')">Accepter</button>
            <button (click)="decide(a, 'A_COMPLETER')">À compléter</button>
            <button (click)="decide(a, 'REFUSEE')">Refuser</button>
            @if (a.status === 'ACCEPTEE' && !stage) { <button (click)="createInternship(a)">Créer le stage</button> }
            @if (stage) { <button (click)="openInternship(stage)">Voir le stage</button> }
          </div>
        </div>
      }
    </section>
  `,
})
export class ApplicationsComponent implements OnInit {
  readonly store = inject(Store);
  private readonly api = inject(ApiService);
  form = emptyApplication();

  ngOnInit() {
    this.form.offerId = this.store.preselectedOfferId();
    this.store.preselectedOfferId.set('');
  }

  openOffers() { return this.store.offers().filter((o) => o.status === 'OUVERTE'); }

  internshipFor(a: Application) { return this.store.internships().find((i) => i.application.id === a.id); }

  submit() {
    this.store.run(() => this.api.post('/applications', { ...this.form, offerId: Number(this.form.offerId) }));
  }

  decide(a: Application, status: string) {
    const comment = status === 'ACCEPTEE' ? '' : prompt('Motif obligatoire :');
    if (status !== 'ACCEPTEE' && !comment) return;
    this.store.run(() => this.api.patch(`/applications/${a.id}/decision`, { status, comment }));
  }

  createInternship(a: Application) {
    this.store.run(async () => {
      const created = await this.api.post<Internship>(`/internships/from-application/${a.id}`);
      this.store.selectedInternshipId.set(created.id);
    }, () => this.store.tab.set('internships'));
  }

  openInternship(i: Internship) {
    this.store.selectedInternshipId.set(i.id);
    this.store.tab.set('internships');
  }
}
