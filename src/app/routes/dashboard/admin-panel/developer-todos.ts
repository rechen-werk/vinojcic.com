import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { environment } from '../../../../environments/environment';
import { SubmitButton } from '../../../components/submit-button/submit-button';
import { NotificationService } from '../../../components/notifications/NotificationService';
import { nonBlank } from '../../../forms/validators';

const todoPriorities = ['LOW', 'MEDIUM', 'HIGH'] as const;
const todoStatuses = ['OPEN', 'IN_PROGRESS', 'COMPLETED'] as const;
type TodoPriority = (typeof todoPriorities)[number];
type TodoStatus = (typeof todoStatuses)[number];

interface DeveloperTodo {
  id: number;
  title: string;
  description: string;
  status: TodoStatus;
  priority: TodoPriority;
  category: string;
  createdAt: string;
  updatedAt: string;
  version: number;
}

@Component({
  selector: 'app-developer-todos',
  imports: [FormsModule, ReactiveFormsModule, SubmitButton, TranslatePipe],
  templateUrl: './developer-todos.html',
  styleUrl: './developer-todos.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class DeveloperTodos implements OnInit {
  todos: DeveloperTodo[] = [];
  protected readonly priorities = todoPriorities;
  protected readonly statuses = todoStatuses;
  private readonly timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  private readonly forms = inject(FormBuilder).nonNullable;
  protected readonly todoForm = this.forms.group({
    title: ['', [nonBlank, Validators.maxLength(200)]],
    description: ['', Validators.maxLength(5000)],
    status: this.forms.control<TodoStatus>('OPEN'),
    priority: this.forms.control<TodoPriority>('MEDIUM'),
    category: ['', Validators.maxLength(80)],
  });
  protected statusFilter: 'all' | TodoStatus = 'all';
  protected priorityFilter: 'all' | TodoPriority = 'all';
  protected searchQuery = '';
  editingId: number | null = null;
  protected conflictingTodo: DeveloperTodo | null = null;
  private editingVersion: number | null = null;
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
      const matchesStatus = this.statusFilter === 'all' || todo.status === this.statusFilter;
      const matchesPriority = this.priorityFilter === 'all' || todo.priority === this.priorityFilter;
      return (
        matchesStatus &&
        matchesPriority &&
        (!query ||
          todo.title.toLocaleLowerCase().includes(query) ||
          todo.description.toLocaleLowerCase().includes(query) ||
          todo.category.toLocaleLowerCase().includes(query))
      );
    });
  }

  protected get completedCount(): number {
    return this.todos.filter((todo) => todo.status === 'COMPLETED').length;
  }

  protected formatTimestamp(value: string): string {
    const time = Date.parse(value);
    return Number.isNaN(time) ? '' : this.timestamp.format(time);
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
    this.todoForm.reset({
      title: todo.title,
      description: todo.description,
      status: todo.status,
      priority: todo.priority,
      category: todo.category,
    });
  }

  reset() {
    this.editingId = null;
    this.editingVersion = null;
    this.conflictingTodo = null;
    this.todoForm.reset();
  }

  save = async () => {
    if (this.saving || this.loading || this.conflictingTodo || this.todoForm.invalid) return;
    this.saving = true;
    const form = this.todoForm.getRawValue();
    const input = { ...form, title: form.title.trim(), category: form.category.trim() };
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
          {
            title: todo.title,
            description: todo.description,
            status: todo.status === 'COMPLETED' ? 'OPEN' : 'COMPLETED',
            version: todo.version,
          },
          { withCredentials: true },
        ),
      );
      this.todos = this.todos.map((item) => (item.id === saved.id ? saved : item));
      if (this.editingId === saved.id && this.editingVersion === todo.version) {
        this.editingVersion = saved.version;
        const status = this.todoForm.controls.status;
        if (status.value === todo.status) status.setValue(saved.status);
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
