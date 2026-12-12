import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-avisocomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './avisocomponent.html',
  styleUrl: './avisocomponent.css',
})
export class Avisocomponent {}
