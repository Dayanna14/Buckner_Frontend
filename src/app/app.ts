import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Cargandocomponent } from './components/cargandocomponent/cargandocomponent';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Cargandocomponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('RedBeca');
}
