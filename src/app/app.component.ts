import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { HeaderComponent } from './header/header.component';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from './footer/footer.component';
import { Notification } from './components/notifications/notification/notification';
import { TranslateService } from '@ngx-translate/core';
import { UserService } from '../services/auth-service/user.service';
import { AppearanceService } from '../services/appearance.service';
import { parseLanguage } from '../model/Language';
import { filter, map, withLatestFrom } from 'rxjs';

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
    this.userService.user$
      .pipe(withLatestFrom(this.userService.loggedOutLanguage$), takeUntilDestroyed())
      .subscribe(([user, guestLanguage]) => {
        const language = parseLanguage(user?.language) ?? guestLanguage;
        this.translate.use(language.toLowerCase());
      });
  }
}
