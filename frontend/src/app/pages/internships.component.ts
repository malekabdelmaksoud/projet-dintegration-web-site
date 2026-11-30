import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, errorMessage } from '../api.service';
import { Store } from '../store.service';
import { CONVENTION_LABELS, Evaluation, INTERNSHIP_LABELS, Internship, JournalEntry } from '../models';

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const emptyEvaluation = (): Record<string, string | number> =>
  ({ evaluatorType: 'ACADEMIQUE', technical: '', autonomy: '', communication: '', report: '', comment: '' });

@Component({
  selector: 'app-internship-detail',
  standalone: true,
  imports: [FormsModule],
  template: `
    @let i = internship();
    <section class="panel detail">
      <div class="panel-head">
        <div>
          <h2>{{ i.application.studentName }}</h2>
          <small class="muted">{{ i.application.offer.company.name }} · {{ i.application.subject }} · {{ i.application.startDate }} → {{ i.application.endDate }}</small>
        </div>
        <div class="btn-row">
          <span class="tag">{{ statusLabels[i.status] }}</span>
          @if (i.finalGrade != null) { <span class="tag ok">Note finale : {{ i.finalGrade.toFixed(2) }} / 20</span> }
        </div>
      </div>

      <div class="block">
        <h3>1. Convention de stage
          <span [class]="i.conventionStatus === 'VALIDEE' ? 'tag ok' : i.conventionStatus === 'REFUSEE' ? 'tag bad' : 'tag'">{{ conventionLabels[i.conventionStatus] }}</span>
        </h3>
        @if (i.conventionComment) { <p class="note-bad">Motif du refus : {{ i.conventionComment }}</p> }
        <div class="btn-row">
          <button class="btn" (click)="printConvention()">🖨 Générer la convention (PDF)</button>
          @if (i.conventionStatus === 'BROUILLON' || i.conventionStatus === 'REFUSEE') {
            <button class="btn" (click)="setConvention('EN_ATTENTE')">Soumettre pour validation</button>
          }
          @if (i.conventionStatus === 'EN_ATTENTE') {
            <button class="btn" (click)="setConvention('VALIDEE')">✓ Valider</button>
            <button class="btn danger" (click)="refuseConvention()">✗ Refuser</button>
          }
        </div>
      </div>

      <div class="block">
        <h3>2. Encadrants</h3>
        <form ngNativeValidate (ngSubmit)="saveSupervisors()">
          <input name="academic" placeholder="Encadrant académique" [(ngModel)]="supervisors.academic">
          <input name="professional" placeholder="Encadrant professionnel" [(ngModel)]="supervisors.professional">
          <button class="primary" [disabled]="i.status === 'CLOTURE'">Enregistrer</button>
        </form>
      </div>

      <div class="block">
        <h3>3. Cycle du stage</h3>
        <div class="btn-row">
          @if (i.status === 'PREVU') { <button class="btn" (click)="advance()">▶ Démarrer le stage</button> }
          @if (i.status === 'RAPPORT_DEPOSE') { <button class="btn" (click)="advance()">🔒 Clôturer le stage</button> }
          @if (i.status === 'EN_COURS') { <small class="muted">Le stage passera à « Rapport déposé » dès le dépôt du rapport.</small> }
          @if (i.status === 'CLOTURE') { <small class="muted">Dossier clôturé.</small> }
        </div>
      </div>

      <div class="block">
        <h3>4. Journal d'activités</h3>
        @if (i.status === 'EN_COURS') {
          <form ngNativeValidate (ngSubmit)="addEntry()">
            <label>Début de semaine<input name="weekStart" type="date" required [(ngModel)]="entry.weekStart"></label>
            <textarea name="content" required placeholder="Activités réalisées cette semaine" [(ngModel)]="entry.content"></textarea>
            <button class="primary">Ajouter</button>
          </form>
        }
        @for (j of journal(); track j.id) {
          <div class="journal">
            <b>Semaine du {{ j.weekStart }}</b>
            <p>{{ j.content }}</p>
            @if (j.supervisorComment) { <p class="note-ok">Encadrant : {{ j.supervisorComment }}</p> }
            <button class="btn" (click)="commentEntry(j)">Commenter</button>
          </div>
        } @empty {
          <p class="muted">Aucune entrée.</p>
        }
      </div>

      <div class="block">
        <h3>5. Rapport de stage</h3>
        @if (i.reportFileName) {
          <p>📄 <a [href]="api.base + '/internships/' + i.id + '/report'">{{ i.reportFileName }}</a>
            <small class="muted"> — déposé le {{ i.reportSubmittedAt }}</small></p>
        } @else {
          <p class="muted">Aucun rapport déposé.</p>
        }
        @if (i.status === 'EN_COURS' || i.status === 'RAPPORT_DEPOSE') {
          <label class="btn upload">
            ⬆ {{ i.reportFileName ? 'Remplacer le rapport' : 'Déposer le rapport' }} (PDF, DOC, DOCX — 10 Mo max)
            <input type="file" accept=".pdf,.doc,.docx" hidden (change)="onFile($event)">
          </label>
        }
      </div>

      <div class="block">
        <h3>6. Évaluation</h3>
        <div class="btn-row">
          @for (type of evaluatorTypes; track type.id) {
            @let ev = evaluated(type.id);
            <span [class]="ev ? 'tag ok' : 'tag'">{{ type.label }} : {{ ev ? ev.average + ' / 20' : 'à faire' }}</span>
          }
        </div>
        @if (i.status === 'RAPPORT_DEPOSE') {
          <form ngNativeValidate (ngSubmit)="submitEvaluation()">
            <select name="evaluatorType" [(ngModel)]="evaluation['evaluatorType']">
              <option value="ACADEMIQUE">Encadrant académique</option>
              <option value="PROFESSIONNEL">Encadrant professionnel</option>
            </select>
            <span></span>
            @for (c of criteria; track c.key) {
              <label>{{ c.label }} (/20)
                <input [name]="c.key" type="number" min="0" max="20" required [(ngModel)]="evaluation[c.key]">
              </label>
            }
            <textarea name="comment" placeholder="Appréciation (facultatif)" [(ngModel)]="evaluation['comment']"></textarea>
            <button class="primary">Enregistrer l'évaluation</button>
          </form>
        }
        <small class="muted">Note finale = 60 % encadrant académique + 40 % encadrant professionnel (arrondie à 2 décimales).</small>
      </div>
    </section>
  `,
})
export class InternshipDetailComponent implements OnInit {
  readonly store = inject(Store);
  readonly api = inject(ApiService);
  readonly internship = input.required<Internship>();

  readonly statusLabels = INTERNSHIP_LABELS;
  readonly conventionLabels = CONVENTION_LABELS;
  readonly evaluatorTypes = [{ id: 'ACADEMIQUE', label: 'Académique' }, { id: 'PROFESSIONNEL', label: 'Professionnel' }];
  readonly criteria = [
    { key: 'technical', label: 'Compétences techniques' },
    { key: 'autonomy', label: 'Autonomie' },
    { key: 'communication', label: 'Communication' },
    { key: 'report', label: 'Qualité du rapport' },
  ];

  readonly journal = signal<JournalEntry[]>([]);
  readonly evaluations = signal<Evaluation[]>([]);
  supervisors = { academic: '', professional: '' };
  entry = { weekStart: '', content: '' };
  evaluation = emptyEvaluation();

  ngOnInit() {
    const i = this.internship();
    this.supervisors = { academic: i.academicSupervisor ?? '', professional: i.professionalSupervisor ?? '' };
    this.loadSub().catch((e) => this.store.error.set(errorMessage(e)));
  }

  private async loadSub() {
    const id = this.internship().id;
    const [journal, evaluations] = await Promise.all([
      this.api.get<JournalEntry[]>(`/internships/${id}/journal`),
      this.api.get<Evaluation[]>(`/internships/${id}/evaluations`),
    ]);
    this.journal.set(journal);
    this.evaluations.set(evaluations);
  }

  private async act(action: () => Promise<unknown>) {
    try {
      this.store.error.set('');
      await action();
      await this.store.load();
      await this.loadSub();
    } catch (e) {
      this.store.error.set(errorMessage(e));
    }
  }

  private ask(message: string) {
    const answer = prompt(message);
    return answer && answer.trim() ? answer.trim() : null;
  }

  private get id() { return this.internship().id; }

  evaluated(type: string) { return this.evaluations().find((e) => e.evaluatorType === type); }

  setConvention(status: string, comment?: string) {
    return this.act(() => this.api.patch(`/internships/${this.id}/convention`, { status, comment }));
  }

  refuseConvention() {
    const reason = this.ask('Motif du refus (obligatoire) :');
    if (reason) this.setConvention('REFUSEE', reason);
  }

  saveSupervisors() { return this.act(() => this.api.patch(`/internships/${this.id}/supervisors`, this.supervisors)); }

  advance() { return this.act(() => this.api.post(`/internships/${this.id}/advance`)); }

  addEntry() {
    return this.act(async () => {
      await this.api.post(`/internships/${this.id}/journal`, this.entry);
      this.entry = { weekStart: '', content: '' };
    });
  }

  commentEntry(j: JournalEntry) {
    const comment = this.ask("Commentaire de l'encadrant :");
    if (comment) this.act(() => this.api.patch(`/journal/${j.id}/comment`, { comment }));
  }

  onFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    this.act(() => this.api.upload(`/internships/${this.id}/report`, form));
  }

  submitEvaluation() {
    const e = this.evaluation;
    const body = {
      evaluatorType: e['evaluatorType'],
      technical: Number(e['technical']), autonomy: Number(e['autonomy']),
      communication: Number(e['communication']), report: Number(e['report']),
      comment: e['comment'],
    };
    return this.act(async () => {
      await this.api.post(`/internships/${this.id}/evaluations`, body);
      this.evaluation = emptyEvaluation();
    });
  }

  /** Ouvre la convention dans une fenêtre d'impression (« Enregistrer au format PDF »). */
  printConvention() {
    const i = this.internship();
    const a = i.application, o = a.offer, c = o.company;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Convention de stage</title>
    <style>body{font-family:Georgia,serif;max-width:760px;margin:40px auto;line-height:1.6;color:#111}
    h1{text-align:center;font-size:22px;margin-bottom:4px}.sub{text-align:center;color:#555;margin-bottom:32px}
    h2{font-size:15px;border-bottom:1px solid #999;padding-bottom:4px;margin-top:26px}
    .sign{display:flex;justify-content:space-between;margin-top:60px;text-align:center}.sign div{width:30%;border-top:1px solid #333;padding-top:6px;font-size:13px}</style></head><body>
    <h1>CONVENTION DE STAGE</h1><div class="sub">ISET Sidi Bouzid — Statut : ${esc(CONVENTION_LABELS[i.conventionStatus])}</div>
    <h2>Article 1 — Parties</h2>
    <p><b>Établissement :</b> ISET Sidi Bouzid<br><b>Entreprise d'accueil :</b> ${esc(c.name)}${c.address ? ', ' + esc(c.address) : ''}<br>
    <b>Étudiant :</b> ${esc(a.studentName)} (${esc(a.studentEmail)})</p>
    <h2>Article 2 — Objet et durée</h2>
    <p><b>Sujet :</b> ${esc(a.subject)}<br><b>Offre :</b> ${esc(o.title)}<br><b>Période :</b> du ${esc(a.startDate)} au ${esc(a.endDate)}</p>
    <h2>Article 3 — Encadrement</h2>
    <p><b>Encadrant académique :</b> ${esc(i.academicSupervisor || 'à désigner')}<br><b>Encadrant professionnel :</b> ${esc(i.professionalSupervisor || 'à désigner')}</p>
    <h2>Article 4 — Engagements</h2>
    <p>L'entreprise accueille le stagiaire et lui confie des missions en lien avec le sujet. L'étudiant respecte le règlement de l'entreprise, tient son journal d'activités et dépose son rapport avant la date limite. L'établissement assure le suivi pédagogique et l'évaluation.</p>
    <div class="sign"><div>L'étudiant</div><div>L'établissement</div><div>L'entreprise</div></div>
    <script>window.onload=function(){window.print()}<\/script></body></html>`);
    w.document.close();
  }
}

@Component({
  selector: 'app-internships',
  standalone: true,
  imports: [InternshipDetailComponent],
  template: `
    <div class="split">
      <div>
        @for (i of store.internships(); track i.id) {
          <article class="item selectable" [class.on]="i.id === store.selectedInternshipId()" (click)="store.selectedInternshipId.set(i.id)">
            <span class="tag">{{ statusLabels[i.status] }}</span>
            <h3>{{ i.application.studentName }}</h3>
            <small>{{ i.application.offer.company.name }}</small>
          </article>
        } @empty {
          <section class="panel"><p class="muted">Aucun stage. Acceptez une candidature puis cliquez sur « Créer le stage ».</p></section>
        }
      </div>

      @for (s of selected(); track s.id) {
        <app-internship-detail [internship]="s" />
      } @empty {
        <section class="panel"><p class="muted">Sélectionnez un stage pour le suivre.</p></section>
      }
    </div>
  `,
})
export class InternshipsComponent {
  readonly store = inject(Store);
  readonly statusLabels = INTERNSHIP_LABELS;

  /** Tableau de 0 ou 1 élément : le @for (track id) recrée le détail à chaque changement de stage. */
  readonly selected = computed(() => {
    const found = this.store.internships().find((i) => i.id === this.store.selectedInternshipId());
    return found ? [found] : [];
  });
}
