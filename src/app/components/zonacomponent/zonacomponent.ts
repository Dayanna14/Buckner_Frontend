import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-zonacomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './zonacomponent.html',
  styleUrl: './zonacomponent.css',
})
export class Zonacomponent {}
