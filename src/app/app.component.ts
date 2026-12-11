import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HeaderComponent } from './header/header.component';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { FooterComponent } from './footer/footer.component';
import { Notification } from './components/notifications/notification/notification';
import { TranslateService } from '@ngx-translate/core';
import { UserService } from '../services/auth-service/user.service';
import { filter, map } from 'rxjs';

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
    let browserLang = localStorage.getItem('lang') ?? this.translate.getBrowserLang();
    if (!browserLang || !['en', 'de', 'hr'].includes(browserLang)) {
      browserLang = 'en';
    }
    this.translate.use(this.translate.getBrowserLang() ?? 'en');
    this.userService.user$.subscribe((cu) => {
      let lang = cu?.language.toLowerCase();
      this.translate.use(lang ?? browserLang);
    });
  }
}
