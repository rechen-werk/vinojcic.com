import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'submit-button',
  imports: [],
  templateUrl: './submit-button.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './submit-button.scss',
})
export class SubmitButton {
  inProgress = false;
  @Input({ required: true }) text!: string;
  @Input({ required: true }) action!: () => Promise<void>;
  @Input() disabled = false;

  async run() {
    if (this.inProgress) return;
    this.inProgress = true;
    try {
      await this.action().then();
    } finally {
      this.inProgress = false;
    }
  }
}
