import { Component, Input, ChangeDetectionStrategy, signal } from '@angular/core';

@Component({
  selector: 'submit-button',
  imports: [],
  templateUrl: './submit-button.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './submit-button.scss',
})
export class SubmitButton {
  protected readonly inProgress = signal(false);
  @Input({ required: true }) text!: string;
  @Input({ required: true }) action!: () => Promise<void>;
  @Input() disabled = false;

  async run() {
    if (this.inProgress()) return;
    this.inProgress.set(true);
    try {
      await this.action();
    } finally {
      this.inProgress.set(false);
    }
  }
}
