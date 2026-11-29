import { ChangeDetectionStrategy, Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { NotificationService } from '../../../components/notifications/NotificationService';

interface Credential {
  id: string;
  name: string;
  expires_at: string;
  revoked: boolean;
}
interface Proposal {
  id: number;
  todo_id: number;
  title: string;
  description: string;
  status: string;
  agent_name: string;
}
interface Audit {
  id: number;
  actor: string;
  action: string;
  details: string;
  created_at: string;
}

@Component({
  selector: 'app-agent-access',
  imports: [FormsModule, SubmitButton],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './agent-access.html',
  styleUrl: './agent-access.scss',
})
export class AgentAccess implements OnInit {
  @Output() backlogChanged = new EventEmitter<void>();
  credentials: Credential[] = [];
  proposals: Proposal[] = [];
  audit: Audit[] = [];
  name = '';
  days = 7;
  token = '';
  busy = false;
  private readonly url = `${environment.API_BASE_URL}/admin/agents`;
  private readonly options = { withCredentials: true };
  constructor(
    private readonly http: HttpClient,
    private readonly notification: NotificationService,
  ) {}
  ngOnInit() {
    void this.load();
  }

  async load() {
    this.busy = true;
    try {
      [this.credentials, this.proposals, this.audit] = await Promise.all([
        firstValueFrom(this.http.get<Credential[]>(this.url, this.options)),
        firstValueFrom(this.http.get<Proposal[]>(`${this.url}/proposals`, this.options)),
        firstValueFrom(this.http.get<Audit[]>(`${this.url}/audit`, this.options)),
      ]);
    } catch {
      this.notification.error('Agentendaten konnten nicht geladen werden.');
    } finally {
      this.busy = false;
    }
  }

  issue = async () => {
    if (this.busy || !this.name.trim() || this.days < 1 || this.days > 90) return;
    await this.perform(async () => {
      const result = await firstValueFrom(
        this.http.post<{ token: string }>(this.url, { name: this.name, days: this.days }, this.options),
      );
      this.token = result.token;
      this.name = '';
    });
  };

  async revoke(agent: Credential) {
    if (!confirm(`Zugang für "${agent.name}" widerrufen?`)) return;
    await this.perform(async () => {
      await firstValueFrom(this.http.delete(`${this.url}/${agent.id}`, this.options));
      this.token = '';
    });
  }

  async review(proposal: Proposal, approve: boolean) {
    await this.perform(async () => {
      await firstValueFrom(this.http.post(`${this.url}/proposals/${proposal.id}/review`, { approve }, this.options));
      if (approve) this.backlogChanged.emit();
    });
  }

  private async perform(action: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    try {
      await action();
    } catch {
      this.notification.error(
        'Aktion fehlgeschlagen. Bei Konflikten wurde das Todo bereits geändert; einen neuen Vorschlag anfordern.',
      );
      return;
    } finally {
      this.busy = false;
    }
    await this.load();
  }
}
