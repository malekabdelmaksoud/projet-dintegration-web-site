export interface Company {
  id: number;
  name: string;
  address?: string;
  sector?: string;
  email?: string;
  phone?: string;
}

export interface Offer {
  id: number;
  title: string;
  description?: string;
  deadline?: string | null;
  status: string;
  company: Company;
}

export interface Application {
  id: number;
  studentName: string;
  studentEmail: string;
  subject: string;
  startDate: string;
  endDate: string;
  submittedAt: string;
  status: string;
  comment?: string | null;
  offer: Offer;
}

export interface Internship {
  id: number;
  application: Application;
  academicSupervisor?: string | null;
  professionalSupervisor?: string | null;
  status: string;
  conventionStatus: string;
  conventionComment?: string | null;
  reportFileName?: string | null;
  reportSubmittedAt?: string | null;
  finalGrade?: number | null;
}

export interface JournalEntry {
  id: number;
  weekStart: string;
  content: string;
  supervisorComment?: string | null;
}

export interface Evaluation {
  id: number;
  evaluatorType: string;
  technical: number;
  autonomy: number;
  communication: number;
  report: number;
  comment?: string | null;
  average: number;
}

export interface Stats {
  totals: { companies: number; offers: number; applications: number; internships: number };
  applicationsByStatus: Record<string, number>;
  internshipsByStatus: Record<string, number>;
  internshipsByCompany: { company: string; count: number }[];
  averageGrade: number | null;
}

export const INTERNSHIP_LABELS: Record<string, string> = {
  PREVU: 'Prévu', EN_COURS: 'En cours', RAPPORT_DEPOSE: 'Rapport déposé', CLOTURE: 'Clôturé',
};
export const APPLICATION_LABELS: Record<string, string> = {
  BROUILLON: 'Brouillon', EN_ATTENTE: 'En attente', A_COMPLETER: 'À compléter', ACCEPTEE: 'Acceptée', REFUSEE: 'Refusée',
};
export const CONVENTION_LABELS: Record<string, string> = {
  BROUILLON: 'Brouillon', EN_ATTENTE: 'En attente de validation', VALIDEE: 'Validée', REFUSEE: 'Refusée',
};
