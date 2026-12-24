import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-pendientescomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './pendientescomponent.html',
  styleUrl: './pendientescomponent.css',
})
export class Pendientescomponent {}
