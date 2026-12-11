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
  imports: [RouterLink, NgOptimizedImage, AsyncPipe, TranslatePipe],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './header.component.scss',
})
export class HeaderComponent {
  isUserMenuOpen = false;
  currentUser: User | null = null;
  loggedOutLanguage: Language = 'EN';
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

  toggleUserMenu(): void {
    this.isUserMenuOpen = !this.isUserMenuOpen;
  }

  closeUserMenu(): void {
    this.isUserMenuOpen = false;
  }

  async onLogout() {
    this.userService.logout();
    await this.router.navigateByUrl('/');
  }

  async onSettings() {
    this.closeUserMenu();
    await this.router.navigateByUrl('/settings');
  }

  setLanguage(language: Language): void {
    this.closeUserMenu();
    this.userService.setLang(language);
  }
}
