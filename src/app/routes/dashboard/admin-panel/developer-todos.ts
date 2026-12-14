import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { NotificationService } from '../../../components/notifications/NotificationService';

interface DeveloperTodo {
  id: number;
  title: string;
  description: string;
  completed: boolean;
}

@Component({
  selector: 'app-developer-todos',
  imports: [FormsModule, SubmitButton],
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
  completed = false;
  loading = true;
  saving = false;
  private readonly url = `${environment.API_BASE_URL}/admin/developer-todos`;

  constructor(
    private readonly http: HttpClient,
    private readonly notification: NotificationService,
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
      this.notification.error('Die Developer-Todos konnten nicht geladen werden.');
    } finally {
      this.loading = false;
    }
  }

  edit(todo: DeveloperTodo) {
    this.editingId = todo.id;
    this.title = todo.title;
    this.description = todo.description;
    this.completed = todo.completed;
  }

  reset() {
    this.editingId = null;
    this.title = '';
    this.description = '';
    this.completed = false;
  }

  save = async () => {
    if (this.saving || this.loading || !this.title.trim()) return;
    this.saving = true;
    const input = { title: this.title.trim(), description: this.description, completed: this.completed };
    try {
      const saved = await firstValueFrom(
        this.editingId === null
          ? this.http.post<DeveloperTodo>(this.url, input, { withCredentials: true })
          : this.http.put<DeveloperTodo>(`${this.url}/${this.editingId}`, input, { withCredentials: true }),
      );
      this.todos =
        this.editingId === null
          ? [...this.todos, saved]
          : this.todos.map((todo) => (todo.id === saved.id ? saved : todo));
      this.reset();
    } catch {
      this.notification.error('Speichern fehlgeschlagen. Deine Eingaben bleiben erhalten.');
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
      if (this.editingId === saved.id) this.completed = saved.completed;
    } catch {
      this.notification.error('Der Status konnte nicht gespeichert werden.');
    } finally {
      this.saving = false;
    }
  }
}
