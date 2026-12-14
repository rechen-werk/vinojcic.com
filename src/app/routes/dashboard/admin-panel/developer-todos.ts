import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { environment } from '../../../../environments/environment';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { NotificationService } from '../../../components/notifications/NotificationService';

interface DeveloperTodo {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  version: number;
}

@Component({
  selector: 'app-developer-todos',
  imports: [FormsModule, SubmitButton, TranslatePipe],
  templateUrl: './developer-todos.html',
  styleUrl: './developer-todos.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class DeveloperTodos implements OnInit {
  todos: DeveloperTodo[] = [];
  protected statusFilter: 'all' | 'open' | 'completed' = 'all';
  protected searchQuery = '';
  title = '';
  description = '';
  editingId: number | null = null;
  protected conflictingTodo: DeveloperTodo | null = null;
  private editingVersion: number | null = null;
  completed = false;
  loading = true;
  saving = false;
  private readonly url = `${environment.API_BASE_URL}/admin/developer-todos`;

  constructor(
    private readonly http: HttpClient,
    private readonly notification: NotificationService,
    private readonly translate: TranslateService,
  ) {}

  protected get filteredTodos(): DeveloperTodo[] {
    const query = this.searchQuery.trim().toLocaleLowerCase();
    return this.todos.filter((todo) => {
      const matchesStatus = this.statusFilter === 'all' || todo.completed === (this.statusFilter === 'completed');
      return (
        matchesStatus &&
        (!query ||
          todo.title.toLocaleLowerCase().includes(query) ||
          todo.description.toLocaleLowerCase().includes(query))
      );
    });
  }

  async ngOnInit() {
    try {
      this.todos = await firstValueFrom(this.http.get<DeveloperTodo[]>(this.url, { withCredentials: true }));
    } catch {
      this.notification.error(this.translate.instant('developer-todos.load-error'));
    } finally {
      this.loading = false;
    }
  }

  edit(todo: DeveloperTodo) {
    this.editingId = todo.id;
    this.editingVersion = todo.version;
    this.conflictingTodo = null;
    this.title = todo.title;
    this.description = todo.description;
    this.completed = todo.completed;
  }

  reset() {
    this.editingId = null;
    this.editingVersion = null;
    this.conflictingTodo = null;
    this.title = '';
    this.description = '';
    this.completed = false;
  }

  save = async () => {
    if (this.saving || this.loading || this.conflictingTodo || !this.title.trim()) return;
    this.saving = true;
    const input = { title: this.title.trim(), description: this.description, completed: this.completed };
    try {
      const saved = await firstValueFrom(
        this.editingId === null
          ? this.http.post<DeveloperTodo>(this.url, input, { withCredentials: true })
          : this.http.put<DeveloperTodo>(
              `${this.url}/${this.editingId}`,
              { ...input, version: this.editingVersion },
              { withCredentials: true },
            ),
      );
      this.todos =
        this.editingId === null
          ? [...this.todos, saved]
          : this.todos.map((todo) => (todo.id === saved.id ? saved : todo));
      this.reset();
    } catch (error) {
      if (this.editingId === null || !(await this.refreshAfterConflict(error, this.editingId))) {
        this.notification.error(this.translate.instant('developer-todos.save-error'));
      }
    } finally {
      this.saving = false;
    }
  };

  async toggle(todo: DeveloperTodo) {
    if (this.saving) return;
    this.saving = true;
    try {
      const saved = await firstValueFrom(
        this.http.put<DeveloperTodo>(
          `${this.url}/${todo.id}`,
          { ...todo, completed: !todo.completed },
          { withCredentials: true },
        ),
      );
      this.todos = this.todos.map((item) => (item.id === saved.id ? saved : item));
      if (this.editingId === saved.id && this.editingVersion === todo.version) {
        this.editingVersion = saved.version;
        this.completed = saved.completed;
      }
    } catch (error) {
      if (!(await this.refreshAfterConflict(error, todo.id))) {
        this.notification.error(this.translate.instant('developer-todos.status-error'));
      }
    } finally {
      this.saving = false;
    }
  }

  protected reviewComplete() {
    if (this.conflictingTodo) {
      this.editingVersion = this.conflictingTodo.version;
      this.completed = this.conflictingTodo.completed;
      this.conflictingTodo = null;
    }
  }

  private async refreshAfterConflict(error: unknown, id: number): Promise<boolean> {
    if (!(error instanceof HttpErrorResponse) || error.status !== 409) return false;
    try {
      this.todos = await firstValueFrom(this.http.get<DeveloperTodo[]>(this.url, { withCredentials: true }));
      if (this.editingId === id) {
        this.conflictingTodo = this.todos.find((todo) => todo.id === id) ?? null;
      }
      this.notification.error(this.translate.instant('developer-todos.conflict'));
      return true;
    } catch {
      return false;
    }
  }
}
