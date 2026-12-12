import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-platocomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './platocomponent.html',
  styleUrl: './platocomponent.css',
})
export class Platocomponent {}
