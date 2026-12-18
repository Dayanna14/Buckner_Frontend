import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-induccioncomponent',
  imports: [Menucomponent, RouterOutlet],
  template: '<app-menucomponent></app-menucomponent><router-outlet></router-outlet>',
  styles: [':host { display:block; min-height:100vh; background:#f6f2fb; }'],
})
export class Induccioncomponent {}
