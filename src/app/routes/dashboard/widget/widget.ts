import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApplicationWidget } from '../../../../model/ApplicationWidget';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'widget',
  imports: [RouterLink],
  templateUrl: './widget.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './widget.scss',
})
export class Widget implements OnInit {
  readonly widget = input.required<ApplicationWidget>();

  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly destination = computed(() => this.router.parseUrl(this.widget().frontend));
  protected readonly preview = signal('');

  ngOnInit(): void {
    this.http
      .get(`${environment.API_BASE_URL}${this.widget().path}/preview`, { responseType: 'text', withCredentials: true })
      .pipe(
        catchError(() => of('')),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((preview) => this.preview.set(preview));
  }
}
