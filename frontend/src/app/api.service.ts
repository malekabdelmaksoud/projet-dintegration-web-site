import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export function errorMessage(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if ([0, 502, 504].includes(e.status)) return 'Impossible de contacter le backend. Démarrez Spring Boot sur le port 8080.';
    return e.error?.message || (typeof e.error === 'string' && e.error) || 'Erreur serveur';
  }
  return e instanceof Error ? e.message : 'Erreur inattendue';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  /** Chemin relatif : en développement, `ng serve` le redirige vers Spring Boot (proxy.conf.json). */
  readonly base = '/api';
  private readonly http = inject(HttpClient);

  get<T>(path: string) { return firstValueFrom(this.http.get<T>(this.base + path)); }
  post<T>(path: string, body?: unknown) { return firstValueFrom(this.http.post<T>(this.base + path, body ?? null)); }
  patch<T>(path: string, body: unknown) { return firstValueFrom(this.http.patch<T>(this.base + path, body)); }
  upload<T>(path: string, form: FormData) { return firstValueFrom(this.http.post<T>(this.base + path, form)); }
}
