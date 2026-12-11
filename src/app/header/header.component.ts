import { CdkMenu, CdkMenuGroup, CdkMenuItem, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { ConnectedPosition } from '@angular/cdk/overlay';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { User } from '../../model/User';
import { AsyncPipe, NgOptimizedImage } from '@angular/common';
import { UserService } from '../../services/auth-service/user.service';
import { TranslatePipe } from '@ngx-translate/core';
import { Language } from '../../model/Language';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    RouterLink,
    NgOptimizedImage,
    AsyncPipe,
    TranslatePipe,
    CdkMenu,
    CdkMenuGroup,
    CdkMenuItem,
    CdkMenuItemRadio,
    CdkMenuTrigger,
  ],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  currentUser: User | null = null;
  loggedOutLanguage: Language = 'EN';
  protected readonly menuPositions: ConnectedPosition[] = [
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -8 },
  ];
  protected readonly languages: ReadonlyArray<{ code: Language; name: string }> = [
    { code: 'EN', name: 'English' },
    { code: 'DE', name: 'Deutsch' },
    { code: 'HR', name: 'Hrvatski' },
  ];

  constructor(
    private router: Router,
    protected userService: UserService,
  ) {
    if (window.self === window.top) {
      this.userService.user$.pipe(takeUntilDestroyed()).subscribe((user) => (this.currentUser = user));
      this.userService.loggedOutLanguage$
        .pipe(takeUntilDestroyed())
        .subscribe((language) => (this.loggedOutLanguage = language));
    }
  }

  async clickOnLogo() {
    await this.router.navigateByUrl('/');
  }

  async onLogout() {
    this.userService.logout();
    await this.router.navigateByUrl('/');
  }

  async onSettings() {
    await this.router.navigateByUrl('/settings');
  }
}
