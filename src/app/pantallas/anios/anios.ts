import { Component } from '@angular/core';
import { Cuenta } from '../../ui/cuenta/cuenta';

@Component({
  selector: 'app-anios',
  imports: [Cuenta],
  template: `
    <h1>Tus años</h1>
    <p>Acá va a quedar el vitral de cada año.</p>
    <app-cuenta />
  `,
})
export class Anios {}
