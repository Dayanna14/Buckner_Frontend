import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-turnocomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './turnocomponent.html',
  styleUrl: './turnocomponent.css',
})
export class Turnocomponent {}
