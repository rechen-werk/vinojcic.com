import { Component, ViewEncapsulation, input } from '@angular/core';

@Component({
  selector: 'details[app-disclosure]',
  templateUrl: './disclosure.html',
  styleUrl: './disclosure.scss',
  encapsulation: ViewEncapsulation.None,
})
export class Disclosure {
  readonly heading = input.required<string>();
}
