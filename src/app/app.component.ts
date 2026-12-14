import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HeaderComponent } from './header/header.component';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from './footer/footer.component';
import { Notification } from './components/notifications/notification/notification';
import { TranslateService } from '@ngx-translate/core';
import { UserService } from '../services/auth-service/user.service';
import { AppearanceService } from '../services/appearance.service';
import { parseLanguage } from '../model/Language';
import { catchError, combineLatest, distinctUntilChanged, EMPTY, filter, map, switchMap } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [HeaderComponent, RouterOutlet, FooterComponent, Notification],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'vinojcic-com';

  private readonly router = inject(Router);
  protected readonly hideFooter = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.routerState.snapshot.root.firstChild?.data['hideFooter'] === true),
    ),
    { initialValue: false },
  );

  constructor(
    private readonly userService: UserService,
    private readonly translate: TranslateService,
  ) {
    inject(AppearanceService);
    const document = inject(DOCUMENT);
    combineLatest([this.userService.user$, this.userService.loggedOutLanguage$])
      .pipe(
        map(([user, guestLanguage]) => (parseLanguage(user?.language) ?? guestLanguage).toLowerCase()),
        distinctUntilChanged(),
        switchMap((language) =>
          this.translate.use(language).pipe(
            map(() => language),
            catchError(() => EMPTY),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((language) => {
        document.documentElement.lang = language;
      });
  }
}
