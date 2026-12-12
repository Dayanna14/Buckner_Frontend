import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menucomponent } from '../menucomponent/menucomponent';

@Component({
  selector: 'app-comprobantecomponent',
  imports: [Menucomponent, RouterOutlet],
  templateUrl: './comprobantecomponent.html',
  styleUrl: './comprobantecomponent.css',
})
export class Comprobantecomponent {}
